from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional


class ShareLinkResponse(BaseModel):
    share_token: str
    share_url: str
    expires_at: datetime
    message: str = "Share link created successfully"


class SharedCompatibilityResponse(BaseModel):
    id: int
    relationship_type: str
    their_birth_date: date
    their_life_path_number: int
    your_life_path_number: int
    compatibility_score: int
    energy_explanation: Optional[str]
    core_strength: Optional[str]
    growth_area: Optional[str]
    personal_message: Optional[str]
    created_at: datetime
    is_shared: bool = True

    class Config:
        from_attributes = True
