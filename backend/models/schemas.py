from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class CampaignCreate(BaseModel):
    code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    niches: list[str] = Field(..., min_items=1)


class CampaignUpdate(BaseModel):
    code: Optional[str] = None
    name: Optional[str] = None
    niches: Optional[list[str]] = None


class DecisionRequest(BaseModel):
    creator_id: int
    status: str = Field(..., pattern="^(shortlisted|backup|rejected|none)$")


class AIRecommendRequest(BaseModel):
    campaign_id: str
    top_n: int = Field(default=10, ge=1, le=50)


class AIDetectRequest(BaseModel):
    creator_ids: Optional[list[int]] = None


class CampaignResponse(BaseModel):
    id: str
    code: str
    name: str
    niches: list[str]
    created_at: str
    decisions: dict[str, list[int]]


class CreatorResponse(BaseModel):
    id: int
    name: str
    platform: str
    niche: list[str]
    followers: int
    engagement_rate: float
    email: Optional[str] = None
    location: str
    avg_views: int
    content_style: list[str]
    score: Optional[float] = None
    decision: Optional[str] = None
    data_issues: Optional[list[str]] = None
