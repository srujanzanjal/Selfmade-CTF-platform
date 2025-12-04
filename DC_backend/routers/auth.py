from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
from models import User, Solve, Question
from schemas import UserRegister, UserLogin, AuthResponse, UserResponse
from auth import verify_password, create_access_token
from datetime import timedelta

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.post("/register", response_model=AuthResponse)
async def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """Register a new user."""
    # Check if username already exists
    existing_user = db.query(User).filter(User.username == user_data.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    # Create new user
    new_user = User(
        username=user_data.username,
        password=user_data.password,
        score=0,
        is_admin=False
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create access token
    access_token = create_access_token(data={"sub": new_user.username})
    
    # Return user data in the format expected by frontend
    user_response = UserResponse(
        id=new_user.id,
        username=new_user.username,
        score=new_user.score,
        solves=0,  # New user has no solves
        role="user",
        solvedQuestions=[]
    )
    
    return AuthResponse(token=access_token, user=user_response)

@router.post("/login", response_model=AuthResponse)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login user and return JWT token."""
    # Find user
    user = db.query(User).filter(User.username == user_data.username).first()
    if not user or not verify_password(user_data.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    if user.is_blocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is blocked"
        )
    
    # Create access token
    access_token = create_access_token(data={"sub": user.username})
    
    # Get user stats with single optimized query
    user_stats = db.execute(text("""
        WITH user_stats AS (
            SELECT 
                -- Get solved question IDs
                GROUP_CONCAT(DISTINCT s.question_id ORDER BY s.question_id) as solved_question_ids,
                -- Count solved questions
                COUNT(DISTINCT s.question_id) as solves_count,
                -- Calculate total score with hints and first-3 bonuses
                COALESCE(SUM(
                    CASE 
                        WHEN s.used_hint = 1 THEN ROUND(q.points * 0.7)
                        ELSE q.points
                    END
                ), 0) as base_score,
                -- First-3 bonus (5 points per question if in first 3)
                COALESCE(SUM(
                    CASE 
                        WHEN s.rank_in_question <= 3 THEN 5
                        ELSE 0
                    END
                ), 0) as first_three_bonus
            FROM dc_users u
            LEFT JOIN (
                SELECT 
                    s.user_id,
                    s.question_id,
                    s.used_hint,
                    ROW_NUMBER() OVER (PARTITION BY s.question_id ORDER BY s.timestamp) as rank_in_question
                FROM dc_solves s
                WHERE s.is_correct = 1
            ) s ON u.id = s.user_id
            LEFT JOIN dc_questions q ON s.question_id = q.id
            WHERE u.id = :user_id
            GROUP BY u.id
        ),
        meta_bonus AS (
            SELECT 
                COALESCE(SUM(awarded_points), 0) as meta_bonus
            FROM dc_meta_submissions
            WHERE user_id = :user_id AND is_correct = 1
        )
        SELECT 
            us.solved_question_ids,
            us.solves_count,
            us.base_score + us.first_three_bonus + COALESCE(mb.meta_bonus, 0) as total_score
        FROM user_stats us
        CROSS JOIN meta_bonus mb
    """), {"user_id": user.id}).fetchone()
    
    if user_stats:
        solved_question_ids = [int(qid) for qid in user_stats.solved_question_ids.split(',')] if user_stats.solved_question_ids else []
        solved_count = int(user_stats.solves_count)
        total_score = int(user_stats.total_score)
    else:
        solved_question_ids = []
        solved_count = 0
        total_score = 0
    
    # Return user data in the format expected by frontend
    user_response = UserResponse(
        id=user.id,
        username=user.username,
        score=total_score,
        solves=solved_count,
        role="admin" if user.is_admin else "user",
        solvedQuestions=solved_question_ids
    )
    
    return AuthResponse(token=access_token, user=user_response)
