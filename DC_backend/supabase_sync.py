"""
Supabase Sync Module for CTF Leaderboard

This module periodically syncs the local leaderboard data to Supabase
for centralized aggregation across multiple instances.
"""

import os
import asyncio
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import SessionLocal

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Environment variables
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")
INSTANCE_ID = os.getenv("INSTANCE_ID", "local_1")

class SupabaseClient:
    """Simple Supabase client for REST API operations"""
    
    def __init__(self, url: str, service_key: str):
        self.url = url.rstrip('/')
        self.headers = {
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "apikey": service_key
        }
    
    async def upsert_leaderboard(self, entries: List[Dict[str, Any]]) -> bool:
        """Upsert leaderboard entries to Supabase"""
        if not entries:
            return True
            
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                url = f"{self.url}/rest/v1/leaderboard_global"
                
                # Use upsert with on_conflict parameter
                response = await client.post(
                    url,
                    headers={
                        **self.headers,
                        "Prefer": "resolution=merge-duplicates"
                    },
                    json=entries
                )
                
                if response.status_code in [200, 201]:
                    return True
                else:
                    logger.error(f"Supabase upsert failed: HTTP {response.status_code} - {response.text}")
                    return False
                    
        except Exception as e:
            logger.error(f"Supabase upsert error: {str(e)}")
            return False

def get_leaderboard_data(db: Session) -> List[Dict[str, Any]]:
    """
    Extract leaderboard data using the same logic as the /leaderboard endpoint.
    This function replicates the core leaderboard computation without HTTP dependencies.
    """
    # Single optimized query to get all leaderboard data (same as original)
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
            us.last_solve_time
        FROM user_scores us
        LEFT JOIN meta_bonuses mb ON us.user_id = mb.user_id
        ORDER BY total_score DESC, us.username ASC
    """)).fetchall()
    
    # Convert to Supabase format
    result = []
    for username, score, solves, last_solve_time in leaderboard_data:
        entry = {
            "username": username,
            "score": int(score),
            "solves": int(solves),
            "last_solve_time": last_solve_time.isoformat() + "Z" if last_solve_time else None,
            "updated_at": datetime.utcnow().isoformat() + "Z",
            "instance_id": INSTANCE_ID
        }
        result.append(entry)
    
    return result

async def sync_leaderboard_to_supabase():
    """Sync current leaderboard data to Supabase"""
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        logger.warning("[SYNC] Supabase configuration missing - skipping sync")
        return
    
    try:
        # Get fresh leaderboard data
        db = SessionLocal()
        try:
            entries = get_leaderboard_data(db)
        finally:
            db.close()
        
        if not entries:
            logger.info("[SYNC] No leaderboard entries to sync")
            return
        
        # Initialize Supabase client and sync
        client = SupabaseClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
        success = await client.upsert_leaderboard(entries)
        
        if success:
            timestamp = datetime.now().strftime("%H:%M:%S")
            logger.info(f"[SYNC] Pushed {len(entries)} leaderboard entries to Supabase at {timestamp}")
        else:
            logger.error(f"[SYNC] Supabase sync failed: upsert operation failed")
            
    except Exception as e:
        logger.error(f"[SYNC] Supabase sync failed: {str(e)}")

async def sync_loop():
    """Background sync loop that runs every 10 seconds"""
    logger.info(f"[SYNC] Starting Supabase sync loop (instance: {INSTANCE_ID})")
    
    while True:
        try:
            await sync_leaderboard_to_supabase()
        except Exception as e:
            logger.error(f"[SYNC] Sync loop error: {str(e)}")
        
        # Wait 10 seconds before next sync
        await asyncio.sleep(10)

async def start_supabase_sync(app):
    """Start the Supabase sync background task"""
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        logger.warning("[SYNC] Supabase not configured - sync disabled")
        return
    
    logger.info(f"[SYNC] Initializing Supabase sync (URL: {SUPABASE_URL}, Instance: {INSTANCE_ID})")
    
    # Create background task
    task = asyncio.create_task(sync_loop())
    
    # Store task reference in app state for cleanup if needed
    if not hasattr(app.state, 'background_tasks'):
        app.state.background_tasks = []
    app.state.background_tasks.append(task)
    
    logger.info("[SYNC] Supabase sync background task started")
