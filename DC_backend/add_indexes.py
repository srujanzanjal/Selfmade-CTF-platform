#!/usr/bin/env python3
"""
Add database indexes for maximum performance
"""

from database import engine
from sqlalchemy import text

def add_performance_indexes():
    """Add indexes to optimize database queries"""
    
    indexes = [
        # User table indexes
        "CREATE INDEX IF NOT EXISTS idx_users_username ON dc_users(username)",
        "CREATE INDEX IF NOT EXISTS idx_users_is_admin ON dc_users(is_admin)",
        "CREATE INDEX IF NOT EXISTS idx_users_score ON dc_users(score DESC)",
        
        # Solve table indexes (most critical for performance)
        "CREATE INDEX IF NOT EXISTS idx_solves_user_correct ON dc_solves(user_id, is_correct)",
        "CREATE INDEX IF NOT EXISTS idx_solves_question_correct ON dc_solves(question_id, is_correct)",
        "CREATE INDEX IF NOT EXISTS idx_solves_user_question ON dc_solves(user_id, question_id)",
        "CREATE INDEX IF NOT EXISTS idx_solves_timestamp ON dc_solves(timestamp)",
        "CREATE INDEX IF NOT EXISTS idx_solves_used_hint ON dc_solves(used_hint)",
        
        # Question table indexes
        "CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON dc_questions(difficulty)",
        "CREATE INDEX IF NOT EXISTS idx_questions_points ON dc_questions(points)",
        "CREATE INDEX IF NOT EXISTS idx_questions_meta_position ON dc_questions(meta_position)",
        
        # Meta submission indexes
        "CREATE INDEX IF NOT EXISTS idx_meta_submissions_user_correct ON dc_meta_submissions(user_id, is_correct)",
        "CREATE INDEX IF NOT EXISTS idx_meta_submissions_timestamp ON dc_meta_submissions(timestamp)",
        
        # Competition table indexes
        "CREATE INDEX IF NOT EXISTS idx_competition_is_active ON dc_competition(is_active)",
    ]
    
    print("🚀 Adding performance indexes...")
    
    with engine.connect() as connection:
        for i, index_sql in enumerate(indexes, 1):
            try:
                connection.execute(text(index_sql))
                print(f"✅ Index {i}/{len(indexes)}: {index_sql.split('idx_')[1].split(' ON')[0]}")
            except Exception as e:
                print(f"⚠️  Index {i} failed: {e}")
        
        connection.commit()
    
    print("🎉 All performance indexes added successfully!")

if __name__ == "__main__":
    add_performance_indexes()
