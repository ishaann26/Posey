from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=200)
    password: str = Field(..., min_length=6, max_length=128)
    name: str = Field(..., min_length=1, max_length=120)
    age: Optional[int] = Field(default=None, ge=5, le=110)
    preferred_sport: str = Field(default="general_fitness")
    playing_level: str = Field(default="Intermediate")


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    age: Optional[int] = Field(default=None, ge=5, le=110)
    preferred_sport: Optional[str] = None
    playing_level: Optional[str] = None
    avatar_data: Optional[str] = None


class SessionCreateRequest(BaseModel):
    id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=200)
    session_type: str = Field(..., pattern="^(live|posture|movement|video)$")
    sport: str = Field(default="general_fitness")
    source_type: str = Field(default="webcam")
    started_at: str
    ended_at: str
    duration_sec: float = Field(..., ge=0)
    avg_confidence: float = Field(..., ge=0, le=1)
    sample_count: int = Field(..., ge=0)
    summary: Dict[str, Any]
    time_series: List[Dict[str, Any]]
    observations: List[Dict[str, Any]]
    insights: List[Dict[str, Any]]
    limitations: List[str]
    snapshot_data: Optional[str] = None
