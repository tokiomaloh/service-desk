import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_active_user
from app.models.user import User
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.services.ai_service import generate_assistant_reply

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/assistant", tags=["AI Assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_assistant(
    data: AssistantChatRequest,
    current_user: User = Depends(get_current_active_user),
):
    try:
        reply = generate_assistant_reply(
            [message.model_dump() for message in data.messages],
            current_user.role_id,
        )
        return {"reply": reply}
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception("Gemini assistant request failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Не удалось получить ответ от ИИ-помощника. Проверьте подключение и настройки API.",
        ) from exc
