from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AssistantMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class AssistantChatRequest(BaseModel):
    conversation_id: int | None = Field(default=None, gt=0)
    messages: list[AssistantMessage] = Field(min_length=1, max_length=12)


class AssistantChatResponse(BaseModel):
    conversation_id: int
    reply: str


class AssistantTicketDraftRequest(BaseModel):
    conversation_id: int = Field(gt=0)


class AssistantTicketDraftResponse(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=1, max_length=10000)
    category_id: int = Field(gt=0)
    priority_id: int = Field(gt=0)
    category_name: str
    priority_name: str
    explanation: str = Field(max_length=1000)


class AssistantConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    created_at: datetime
    updated_at: datetime


class AssistantStoredMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime


class AssistantConversationDetail(AssistantConversationSummary):
    messages: list[AssistantStoredMessage]
