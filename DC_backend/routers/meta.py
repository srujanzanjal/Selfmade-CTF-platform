from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import User, Question, Meta, MetaSubmission, Solve, Competition
from schemas import MetaResponse, MetaFragment, MetaSubmission as MetaSubmissionSchema, MetaSubmissionResponse
from auth import get_current_user
from typing import List

router = APIRouter(prefix="/meta", tags=["meta"])

def normalize_answer(answer: str) -> str:
    """Normalize answer for comparison (trim, lowercase)."""
    return answer.strip().lower()

@router.get("", response_model=MetaResponse)
async def get_meta_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get meta puzzle status for current user."""
    # Get meta configuration
    meta_config = db.query(Meta).filter(Meta.is_active == True).first()
    if not meta_config:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Meta puzzle not available"
        )
    
    # Required fragments should equal total number of challenges
    required_count = db.query(func.count(Question.id)).scalar() or 0
    
    # Get user's solved questions with meta fragments
    solved_questions_with_fragments = db.query(Question).join(
        Solve, (Question.id == Solve.question_id) & (Solve.user_id == current_user.id) & (Solve.is_correct == True)
    ).filter(Question.meta_fragment.isnot(None)).all()
    
    collected_count = len(solved_questions_with_fragments)
    
    # Build fragments list
    fragments = []
    for question in solved_questions_with_fragments:
        fragments.append(MetaFragment(
            position=question.meta_position or 0,
            fragment=question.meta_fragment,
            question_id=question.id
        ))
    
    # Sort fragments by position
    fragments.sort(key=lambda x: x.position)
    
    # Check if unlocked
    unlocked = collected_count >= required_count

    # Has user already been awarded meta points?
    already_awarded = (
        db.query(MetaSubmission)
        .filter(MetaSubmission.user_id == current_user.id, MetaSubmission.is_correct == True)
        .first()
        is not None
    )
    
    return MetaResponse(
        required_count=required_count,
        collected_count=collected_count,
        fragments=fragments,
        unlocked=unlocked,
        awarded=already_awarded
    )

@router.post("/submit", response_model=MetaSubmissionResponse)
async def submit_meta_answer(
    submission: MetaSubmissionSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit meta puzzle answer."""
    # Check if competition is active
    comp = db.query(Competition).first()
    if not comp or not comp.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Competition is currently paused"
        )
    
    # Get meta configuration
    meta_config = db.query(Meta).filter(Meta.is_active == True).first()
    if not meta_config:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Meta puzzle not available"
        )
    
    # Required fragments should equal total number of challenges
    required_count = db.query(func.count(Question.id)).scalar() or 0
    
    solved_questions_with_fragments = db.query(Question).join(
        Solve, (Question.id == Solve.question_id) & (Solve.user_id == current_user.id) & (Solve.is_correct == True)
    ).filter(Question.meta_fragment.isnot(None)).count()
    
    if solved_questions_with_fragments < required_count:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not enough fragments collected"
        )
    
    # Check if answer is correct
    is_correct = normalize_answer(submission.submission) == normalize_answer(meta_config.answer)
    
    # If already has a correct submission, do not award again
    if is_correct:
        prior = (
            db.query(MetaSubmission)
            .filter(MetaSubmission.user_id == current_user.id, MetaSubmission.is_correct == True)
            .first()
        )
        if prior:
            # Already awarded; do not create another row to respect unique constraint
            return MetaSubmissionResponse(correct=True, awarded=0, total_score=current_user.score)

        # Create submission record and award once
        meta_submission = MetaSubmission(
            user_id=current_user.id,
            submission=submission.submission,
            is_correct=True,
            awarded_points=meta_config.bonus_points
        )
        db.add(meta_submission)
        # Award bonus points
        current_user.score += meta_config.bonus_points
        db.commit()
        db.refresh(current_user)
        
        # Broadcast meta solve event (if WebSocket is available)
        try:
            from websocket import broadcast_meta_event
            import asyncio
            asyncio.create_task(broadcast_meta_event(
                current_user.username, 
                meta_config.bonus_points, 
                current_user.score
            ))
        except:
            pass  # WebSocket not available
        
        return MetaSubmissionResponse(correct=True, awarded=meta_config.bonus_points, total_score=current_user.score)
    else:
        # Do not insert incorrect submissions to avoid uniqueness conflicts on (user_id, is_correct)
        return MetaSubmissionResponse(correct=False)

 # removed /meta/check endpoint
