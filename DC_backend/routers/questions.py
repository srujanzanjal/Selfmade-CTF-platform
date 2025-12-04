from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, text
from database import get_db
from models import User, Question, Solve, Competition
from schemas import QuestionResponse, QuestionDetailResponse, AnswerSubmission, AnswerResponse, HintResponse
from auth import get_current_user
from typing import List
import re
import time
from functools import lru_cache

router = APIRouter(prefix="/questions", tags=["questions"])

# Cache for questions (they rarely change)
_questions_cache = {}
_questions_cache_ttl = 300  # 5 minutes cache for questions

def normalize_answer(answer: str) -> str:
    """Normalize answer for comparison (trim, lowercase)."""
    return answer.strip().lower()

def check_answer_correctness(user_answer: str, correct_answer: str) -> bool:
    """Check if user answer matches correct answer (case-insensitive)."""
    return normalize_answer(user_answer) == normalize_answer(correct_answer)

@router.get("", response_model=List[QuestionResponse])
async def get_questions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all questions with solved status for current user - ultra-optimized."""
    
    # Check cache first
    current_time = time.time()
    cache_key = f"questions_{current_user.id}"
    
    if cache_key in _questions_cache:
        cache_data = _questions_cache[cache_key]
        if current_time - cache_data["timestamp"] < _questions_cache_ttl:
            return cache_data["data"]
    
    # Single ultra-optimized query using raw SQL for maximum speed
    query_result = db.execute(text("""
        SELECT 
            q.id,
            q.title,
            q.description,
            q.difficulty,
            q.points,
            q.cipher_text,
            CASE WHEN s.question_id IS NOT NULL THEN 1 ELSE 0 END as solved,
            CASE WHEN s.question_id IS NOT NULL THEN q.meta_fragment ELSE NULL END as meta_fragment
        FROM dc_questions q
        LEFT JOIN (
            SELECT DISTINCT question_id 
            FROM dc_solves 
            WHERE user_id = :user_id AND is_correct = 1
        ) s ON q.id = s.question_id
        ORDER BY q.id
    """), {"user_id": current_user.id}).fetchall()
    
    result = []
    for row in query_result:
        result.append(QuestionResponse(
            id=row.id,
            title=row.title,
            difficulty=row.difficulty.title(),
            description=row.description,
            cipherText=row.cipher_text or "",
            points=row.points,
            solved=bool(row.solved),
            meta_fragment=row.meta_fragment
        ))
    
    # Cache the result
    _questions_cache[cache_key] = {
        "data": result,
        "timestamp": current_time
    }
    
    return result

@router.get("/{question_id}", response_model=QuestionDetailResponse)
async def get_question(
    question_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get specific question details."""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    # Check if user has solved this question
    solved_record = db.query(Solve).filter(
        Solve.user_id == current_user.id,
        Solve.question_id == question.id,
        Solve.is_correct == True
    ).first()
    
    solved = solved_record is not None
    
    # Include meta_fragment only if user has solved the question
    meta_fragment = question.meta_fragment if solved else None
    
    return QuestionDetailResponse(
        id=question.id,
        title=question.title,
        difficulty=question.difficulty.value.title(),
        description=question.description,
        cipherText=question.cipher_text or "",
        points=question.points,
        solved=solved,
        meta_fragment=meta_fragment
    )

@router.post("/{question_id}/submit", response_model=AnswerResponse)
async def submit_answer(
    question_id: int,
    submission: AnswerSubmission,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit an answer for a question."""
    # Check if competition is active
    comp = db.query(Competition).first()
    if not comp or not comp.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Competition is currently paused"
        )
    
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    # Check if user already solved this question
    existing_solve = db.query(Solve).filter(
        Solve.user_id == current_user.id,
        Solve.question_id == question_id,
        Solve.is_correct == True
    ).first()
    
    if existing_solve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question already solved"
        )
    
    # Check if answer is correct
    is_correct = check_answer_correctness(submission.answer, question.answer)
    
    # Check if user used hint for this question
    hint_used = db.query(Solve).filter(
        Solve.user_id == current_user.id,
        Solve.question_id == question_id,
        Solve.used_hint == True
    ).first() is not None
    
    if is_correct:
        # Calculate points
        base_points = question.points
        effective_points = int(base_points * 0.7) if hint_used else base_points
        
        # Check if user is among first 3 solvers
        correct_solves_count = db.query(Solve).filter(
            Solve.question_id == question_id,
            Solve.is_correct == True
        ).count()
        
        first_solver_bonus = 5 if correct_solves_count < 3 else 0
        total_awarded = effective_points + first_solver_bonus
        
        # Update user score
        current_user.score += total_awarded
        
        # Create solve record
        solve_record = Solve(
            user_id=current_user.id,
            question_id=question_id,
            is_correct=True,
            used_hint=hint_used
        )
        db.add(solve_record)
        db.commit()
        db.refresh(current_user)
        
        # Broadcast solve event (if WebSocket is available)
        try:
            from websocket import broadcast_solve_event
            import asyncio
            asyncio.create_task(broadcast_solve_event(
                current_user.username, 
                question_id, 
                total_awarded, 
                current_user.score
            ))
        except:
            pass  # WebSocket not available
        
        # Include meta_fragment if present
        meta_fragment = question.meta_fragment
        
        return AnswerResponse(
            correct=True,
            awarded=total_awarded,
            total_score=current_user.score,
            meta_fragment=meta_fragment,
            message="Correct! Well done!",
            used_hint=hint_used,
            first_solver_bonus=first_solver_bonus
        )
    else:
        # Create failed solve record
        solve_record = Solve(
            user_id=current_user.id,
            question_id=question_id,
            is_correct=False,
            used_hint=hint_used
        )
        db.add(solve_record)
        db.commit()
        
        return AnswerResponse(
            correct=False,
            message="Incorrect answer. Try again!"
        )

@router.post("/{question_id}/hint", response_model=HintResponse)
async def get_hint(
    question_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get hint for a question."""
    # Check if competition is active
    comp = db.query(Competition).first()
    if not comp or not comp.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Competition is currently paused"
        )
    
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    if not question.hint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No hint available for this question"
        )
    
    # Mark that user used hint (create or update solve record)
    existing_solve = db.query(Solve).filter(
        Solve.user_id == current_user.id,
        Solve.question_id == question_id
    ).first()
    
    if existing_solve:
        existing_solve.used_hint = True
    else:
        hint_solve = Solve(
            user_id=current_user.id,
            question_id=question_id,
            is_correct=False,
            used_hint=True
        )
        db.add(hint_solve)
    
    db.commit()
    
    # Broadcast hint event (if WebSocket is available)
    try:
        from websocket import broadcast_hint_event
        import asyncio
        asyncio.create_task(broadcast_hint_event(
            current_user.username, 
            question_id
        ))
    except:
        pass  # WebSocket not available
    
    return HintResponse(hint=question.hint)