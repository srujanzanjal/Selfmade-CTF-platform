from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from models import DifficultyEnum

# Auth schemas
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    score: int
    solves: int
    role: str
    solvedQuestions: Optional[List[int]] = None

    class Config:
        from_attributes = True

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

# Question schemas
class QuestionResponse(BaseModel):
    id: int
    title: str
    difficulty: str
    description: str
    cipherText: str
    points: int
    solved: bool
    meta_fragment: Optional[str] = None
    # Admin-only extras (optional; not returned by public endpoints)
    answer: Optional[str] = None
    hint: Optional[str] = None
    meta_position: Optional[int] = None

    class Config:
        from_attributes = True

class QuestionDetailResponse(BaseModel):
    id: int
    title: str
    difficulty: str
    description: str
    cipherText: str
    points: int
    solved: bool
    meta_fragment: Optional[str] = None

    class Config:
        from_attributes = True

class AnswerSubmission(BaseModel):
    answer: str

class AnswerResponse(BaseModel):
    correct: bool
    awarded: Optional[int] = None
    total_score: Optional[int] = None
    meta_fragment: Optional[str] = None
    message: Optional[str] = None
    used_hint: Optional[bool] = None
    first_solver_bonus: Optional[int] = None

class HintResponse(BaseModel):
    hint: str

# Leaderboard schemas
class LeaderboardEntry(BaseModel):
    rank: int
    username: str
    score: int
    solves: int
    time: str

# Meta schemas
class MetaFragment(BaseModel):
    position: int
    fragment: str
    question_id: int

class MetaResponse(BaseModel):
    required_count: int
    collected_count: int
    fragments: List[MetaFragment]
    unlocked: bool
    awarded: bool = False

class MetaSubmission(BaseModel):
    submission: str

class MetaSubmissionResponse(BaseModel):
    correct: bool
    awarded: Optional[int] = None
    total_score: Optional[int] = None

# Removed MetaCheckResponse as /meta/check endpoint is not used

# Admin schemas
class QuestionCreate(BaseModel):
    title: str = Field(..., max_length=100)
    description: str
    cipher_text: Optional[str] = None
    answer: str = Field(..., max_length=255)
    difficulty: DifficultyEnum
    points: int = Field(..., gt=0)
    hint: Optional[str] = None
    meta_fragment: Optional[str] = None
    meta_position: Optional[int] = None

class QuestionUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    cipher_text: Optional[str] = None
    answer: Optional[str] = Field(None, max_length=255)
    difficulty: Optional[DifficultyEnum] = None
    points: Optional[int] = Field(None, gt=0)
    hint: Optional[str] = None
    meta_fragment: Optional[str] = None
    meta_position: Optional[int] = None

class MetaConfig(BaseModel):
    answer: str = Field(..., max_length=255)
    bonus_points: int = Field(50, gt=0)
    is_active: bool = True
    required_count: Optional[int] = None

class MetaConfigResponse(BaseModel):
    answer: str
    bonus_points: int
    is_active: bool
    required_count: Optional[int]

    class Config:
        from_attributes = True
