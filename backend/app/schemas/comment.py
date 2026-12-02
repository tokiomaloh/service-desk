from datetime import datetime

from pydantic import BaseModel


class CommentCreate(BaseModel):
    text: str


class CommentResponse(BaseModel):
    id: int
    ticket_id: int
    user_id: int
    username: str
    text: str
    created_at: datetime
