from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from database import get_db
from models import User, Question, Meta, Solve, Competition
from schemas import QuestionCreate, QuestionUpdate, MetaConfig, MetaConfigResponse, QuestionResponse
from auth import get_current_admin_user
from typing import List
from datetime import datetime, timedelta

router = APIRouter(prefix="/admin", tags=["admin"])

@router.get("/questions")
async def list_questions(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """List all questions with full fields for admin (including meta_fragment)."""
    qs = db.query(Question).order_by(Question.id).all()
    out: List[dict] = []
    for q in qs:
        out.append({
            "id": q.id,
            "title": q.title,
            "difficulty": q.difficulty.value.title(),
            "description": q.description,
            "cipherText": q.cipher_text or "",
            "points": q.points,
            "solved": False,
            "meta_fragment": q.meta_fragment,
            "answer": q.answer,
            "hint": q.hint,
            "meta_position": q.meta_position,
        })
    return out

@router.get("/users")
async def list_users(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    users = db.query(User).order_by(User.id).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "score": u.score,
            "is_admin": bool(u.is_admin),
            "is_blocked": bool(u.is_blocked),
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]

@router.post("/users/{user_id}/block")
async def block_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    if current_user.id == user_id:
        raise HTTPException(status_code=400, detail="Admins cannot block themselves")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    u.is_blocked = True
    db.commit()
    return {"message": "User blocked", "id": user_id}

@router.post("/users/{user_id}/unblock")
async def unblock_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    u.is_blocked = False
    db.commit()
    return {"message": "User unblocked", "id": user_id}

@router.post("/questions", response_model=QuestionResponse)
async def create_question(
    question_data: QuestionCreate,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Create a new question (admin only)."""
    new_question = Question(
        title=question_data.title,
        description=question_data.description,
        cipher_text=question_data.cipher_text,
        answer=question_data.answer,
        difficulty=question_data.difficulty,
        points=question_data.points,
        hint=question_data.hint,
        meta_fragment=question_data.meta_fragment,
        meta_position=question_data.meta_position
    )
    
    db.add(new_question)
    db.commit()
    db.refresh(new_question)
    
    return QuestionResponse(
        id=new_question.id,
        title=new_question.title,
        difficulty=new_question.difficulty.value.title(),
        description=new_question.description,
        cipherText=new_question.cipher_text or "",
        points=new_question.points,
        solved=False,
        meta_fragment=new_question.meta_fragment,
        answer=new_question.answer,
        hint=new_question.hint,
        meta_position=new_question.meta_position
    )

@router.patch("/questions/{question_id}", response_model=QuestionResponse)
async def update_question(
    question_id: int,
    question_data: QuestionUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Update a question (admin only)."""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    # Update fields that are provided
    update_data = question_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(question, field, value)
    
    db.commit()
    db.refresh(question)
    
    return QuestionResponse(
        id=question.id,
        title=question.title,
        difficulty=question.difficulty.value.title(),
        description=question.description,
        cipherText=question.cipher_text or "",
        points=question.points,
        solved=False,
        meta_fragment=question.meta_fragment,
        answer=question.answer,
        hint=question.hint,
        meta_position=question.meta_position
    )

@router.delete("/questions/{question_id}")
async def delete_question(
    question_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Delete a question (admin only)."""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    # Delete associated solves first
    db.query(Solve).filter(Solve.question_id == question_id).delete()
    
    # Delete the question
    db.delete(question)
    db.commit()
    
    return {"message": "Question deleted successfully"}

@router.post("/event/start")
async def start_event(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Start the competition event (admin only)."""
    comp = db.query(Competition).first()
    if not comp:
        comp = Competition(is_active=True)
        db.add(comp)
    else:
        comp.is_active = True
    db.commit()
    db.refresh(comp)
    return {"message": "Event started successfully", "is_active": comp.is_active}

@router.post("/event/stop")
async def stop_event(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Stop the competition event (admin only)."""
    comp = db.query(Competition).first()
    if not comp:
        comp = Competition(is_active=False)
        db.add(comp)
    else:
        comp.is_active = False
    db.commit()
    db.refresh(comp)
    return {"message": "Event stopped successfully", "is_active": comp.is_active}

@router.get("/event/status")
async def event_status(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    comp = db.query(Competition).first()
    is_active = comp.is_active if comp else True
    return {"is_active": is_active}

@router.get("/stats")
async def admin_stats(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    total_users = db.query(func.count(User.id)).filter(User.is_admin == False).scalar() or 0
    ten_min_ago = datetime.utcnow() - timedelta(minutes=10)
    active_users = db.query(func.count(func.distinct(Solve.user_id))).filter(Solve.timestamp >= ten_min_ago).scalar() or 0
    total_submissions = db.query(func.count(Solve.id)).scalar() or 0
    correct_submissions = db.query(func.count(Solve.id)).filter(Solve.is_correct == True).scalar() or 0
    return {
        "totalUsers": total_users,
        "activeUsers": active_users,
        "totalSubmissions": total_submissions,
        "correctSubmissions": correct_submissions,
    }

@router.get("/activity")
async def admin_activity(
    limit: int = 20,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    rows = (
        db.query(Solve, User.username, Question.title)
        .join(User, User.id == Solve.user_id)
        .join(Question, Question.id == Solve.question_id)
        .order_by(desc(Solve.timestamp))
        .limit(limit)
        .all()
    )
    activity = []
    for solve, username, qtitle in rows:
        activity.append({
            "user": username,
            "question": qtitle,
            "is_correct": bool(solve.is_correct),
            "used_hint": bool(solve.used_hint),
            "timestamp": solve.timestamp.isoformat() if solve.timestamp else None,
        })
    return {"items": activity}

@router.post("/meta", response_model=MetaConfigResponse)
async def set_meta_config(
    meta_data: MetaConfig,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Set meta puzzle configuration (admin only)."""
    # Deactivate existing meta configs
    db.query(Meta).update({"is_active": False})
    
    # Create new meta config
    new_meta = Meta(
        answer=meta_data.answer,
        bonus_points=meta_data.bonus_points,
        is_active=meta_data.is_active,
        required_count=meta_data.required_count
    )
    
    db.add(new_meta)
    db.commit()
    db.refresh(new_meta)
    
    return MetaConfigResponse(
        answer=new_meta.answer,
        bonus_points=new_meta.bonus_points,
        is_active=new_meta.is_active,
        required_count=new_meta.required_count
    )

@router.get("/meta", response_model=MetaConfigResponse)
async def get_meta_config(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get meta puzzle configuration (admin only)."""
    meta_config = db.query(Meta).filter(Meta.is_active == True).first()
    if not meta_config:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active meta configuration found"
        )
    
    return MetaConfigResponse(
        answer=meta_config.answer,
        bonus_points=meta_config.bonus_points,
        is_active=meta_config.is_active,
        required_count=meta_config.required_count
    )
