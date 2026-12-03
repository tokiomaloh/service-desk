from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class TicketHistoryResponse(BaseModel):
    id: int
    ticket_id: int
    user_id: int
    username: str
    event_type: str
    old_status: Optional[str] = None
    new_status: str
    old_assignee_id: Optional[int] = None
    old_assignee_username: Optional[str] = None
    new_assignee_id: Optional[int] = None
    new_assignee_username: Optional[str] = None
    changed_at: datetime

    model_config = ConfigDict(from_attributes=True)
