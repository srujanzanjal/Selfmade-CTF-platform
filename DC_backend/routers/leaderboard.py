from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, asc, desc, text
from database import get_db
from models import User, Solve, Question, MetaSubmission
from schemas import LeaderboardEntry
from auth import get_current_user
from typing import List
import time
from functools import lru_cache
from rate_limiter import check_rate_limit

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])

# Simple in-memory cache for leaderboard (optimized for free hosting)
_leaderboard_cache = {}
_cache_ttl = 10  # 10 seconds cache (longer to reduce DB load)

@router.get("", response_model=List[LeaderboardEntry])
async def get_leaderboard(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get leaderboard with optimized single-query approach for maximum speed."""
    
    # Rate limiting for 40+ teams
    check_rate_limit(request, "/leaderboard")
    
    # Check cache first
    current_time = time.time()
    if "data" in _leaderboard_cache and "timestamp" in _leaderboard_cache:
        if current_time - _leaderboard_cache["timestamp"] < _cache_ttl:
            return _leaderboard_cache["data"]
    
    # Single optimized query to get all leaderboard data
    leaderboard_data = db.execute(text("""
        WITH user_scores AS (
            SELECT 
                u.id as user_id,
                u.username,
                -- Calculate total score with hints and first-3 bonuses
                COALESCE(SUM(
                    CASE 
                        WHEN s.used_hint = 1 THEN ROUND(q.points * 0.7)
                        ELSE q.points
                    END
                ), 0) as base_score,
                -- Count distinct solved questions
                COUNT(DISTINCT s.question_id) as solves_count,
                -- Get last solve time
                MAX(s.timestamp) as last_solve_time,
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
                    s.timestamp,
                    ROW_NUMBER() OVER (PARTITION BY s.question_id ORDER BY s.timestamp) as rank_in_question
                FROM dc_solves s
                WHERE s.is_correct = 1
            ) s ON u.id = s.user_id
            LEFT JOIN dc_questions q ON s.question_id = q.id
            WHERE u.is_admin = 0
            GROUP BY u.id, u.username
        ),
        meta_bonuses AS (
            SELECT 
                user_id,
                COALESCE(SUM(awarded_points), 0) as meta_bonus
            FROM dc_meta_submissions
            WHERE is_correct = 1
            GROUP BY user_id
        )
        SELECT 
            us.username,
            us.base_score + us.first_three_bonus + COALESCE(mb.meta_bonus, 0) as total_score,
            us.solves_count,
            CASE 
                WHEN us.last_solve_time IS NOT NULL 
                THEN TIME_FORMAT(us.last_solve_time, '%H:%i:%s')
                ELSE '--:--:--'
            END as last_solve_time
        FROM user_scores us
        LEFT JOIN meta_bonuses mb ON us.user_id = mb.user_id
        ORDER BY total_score DESC, us.username ASC
    """)).fetchall()
    
    # Convert to response format
    result: List[LeaderboardEntry] = []
    for idx, (username, score, solves, time_str) in enumerate(leaderboard_data, start=1):
        result.append(LeaderboardEntry(
            rank=idx, 
            username=username, 
            score=int(score), 
            solves=int(solves), 
            time=str(time_str)
        ))
    
    # Cache the result
    _leaderboard_cache["data"] = result
    _leaderboard_cache["timestamp"] = current_time
    
    return result
