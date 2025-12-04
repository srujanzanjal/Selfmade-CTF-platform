from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import asc, func, text
from database import get_db
from models import User, Solve, Question, MetaSubmission
from schemas import UserResponse
from auth import get_current_user

router = APIRouter(tags=["users"])

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get current user profile with optimized single query."""
    
    # Single optimized query to get all user data
    user_data = db.execute(text("""
        WITH user_stats AS (
            SELECT 
                u.id,
                u.username,
                u.is_admin,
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
            GROUP BY u.id, u.username, u.is_admin
        ),
        meta_bonus AS (
            SELECT 
                COALESCE(SUM(awarded_points), 0) as meta_bonus
            FROM dc_meta_submissions
            WHERE user_id = :user_id AND is_correct = 1
        )
        SELECT 
            us.id,
            us.username,
            us.is_admin,
            us.solved_question_ids,
            us.solves_count,
            us.base_score + us.first_three_bonus + COALESCE(mb.meta_bonus, 0) as total_score
        FROM user_stats us
        CROSS JOIN meta_bonus mb
    """), {"user_id": current_user.id}).fetchone()
    
    if not user_data:
        # Fallback if no data found
        return UserResponse(
            id=current_user.id,
            username=current_user.username,
            score=0,
            solves=0,
            role="admin" if current_user.is_admin else "user",
            solvedQuestions=[]
        )
    
    # Parse solved question IDs
    solved_question_ids = []
    if user_data.solved_question_ids:
        solved_question_ids = [int(qid) for qid in user_data.solved_question_ids.split(',')]
    
    return UserResponse(
        id=user_data.id,
        username=user_data.username,
        score=int(user_data.total_score),
        solves=int(user_data.solves_count),
        role="admin" if user_data.is_admin else "user",
        solvedQuestions=solved_question_ids
    )
