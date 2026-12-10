import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_active_user
from app.models.assistant_conversation import AssistantConversation, AssistantMessage as StoredAssistantMessage
from app.models.user import User
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantConversationDetail,
    AssistantConversationSummary,
)
from app.services.ai_service import generate_assistant_reply

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/assistant", tags=["AI Assistant"])


@router.get("/conversations", response_model=list[AssistantConversationSummary])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return (
        db.query(AssistantConversation)
        .filter(AssistantConversation.user_id == current_user.id)
        .order_by(AssistantConversation.updated_at.desc())
        .all()
    )


@router.post(
    "/conversations",
    response_model=AssistantConversationSummary,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    conversation = AssistantConversation(user_id=current_user.id, title="Новый диалог")
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get("/conversations/{conversation_id}", response_model=AssistantConversationDetail)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    conversation = (
        db.query(AssistantConversation)
        .filter(
            AssistantConversation.id == conversation_id,
            AssistantConversation.user_id == current_user.id,
        )
        .first()
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Диалог не найден")
    return {
        "id": conversation.id,
        "title": conversation.title,
        "created_at": conversation.created_at,
        "updated_at": conversation.updated_at,
        "messages": conversation.messages,
    }


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    conversation = (
        db.query(AssistantConversation)
        .filter(
            AssistantConversation.id == conversation_id,
            AssistantConversation.user_id == current_user.id,
        )
        .first()
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Диалог не найден")
    db.delete(conversation)
    db.commit()


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_assistant(
    data: AssistantChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    user_messages = [message for message in data.messages if message.role == "user"]
    if not user_messages:
        raise HTTPException(status_code=400, detail="Сообщение пользователя не найдено")
    latest_message = user_messages[-1].content.strip()
    if not latest_message:
        raise HTTPException(status_code=400, detail="Сообщение не может быть пустым")

    conversation = None
    if data.conversation_id is not None:
        conversation = (
            db.query(AssistantConversation)
            .filter(
                AssistantConversation.id == data.conversation_id,
                AssistantConversation.user_id == current_user.id,
            )
            .first()
        )
        if conversation is None:
            raise HTTPException(status_code=404, detail="Диалог не найден")
    else:
        conversation = AssistantConversation(
            user_id=current_user.id,
            title=latest_message[:117] + ("..." if len(latest_message) > 117 else ""),
        )
        db.add(conversation)
        db.flush()

    history = (
        db.query(StoredAssistantMessage)
        .filter(StoredAssistantMessage.conversation_id == conversation.id)
        .order_by(StoredAssistantMessage.created_at.asc(), StoredAssistantMessage.id.asc())
        .all()
    )
    model_messages = [
        {"role": item.role, "content": item.content}
        for item in history[-11:]
    ]
    model_messages.append({"role": "user", "content": latest_message})

    try:
        reply = generate_assistant_reply(model_messages[-12:], current_user.role_id)
        if not history:
            conversation.title = latest_message[:117] + ("..." if len(latest_message) > 117 else "")
        conversation.updated_at = func.now()
        db.add(StoredAssistantMessage(
            conversation_id=conversation.id,
            role="user",
            content=latest_message,
        ))
        db.add(StoredAssistantMessage(
            conversation_id=conversation.id,
            role="assistant",
            content=reply,
        ))
        db.commit()
        db.refresh(conversation)
        return {"conversation_id": conversation.id, "reply": reply}
    except RuntimeError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        db.rollback()
        logger.exception("Gemini assistant request failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Не удалось получить ответ от ИИ-помощника. Проверьте подключение и настройки API.",
        ) from exc
