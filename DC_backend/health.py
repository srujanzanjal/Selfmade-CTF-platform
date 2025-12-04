"""
Health check and keep-alive functionality for free hosting
"""

from fastapi import APIRouter
from sqlalchemy import text
from database import engine
import time
import asyncio
import aiohttp
import os

router = APIRouter()

@router.get("/health")
async def health_check():
    """Health check endpoint for Railway and monitoring"""
    try:
        # Test database connection
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1 as test"))
            test_value = result.fetchone()[0]
        
        if test_value == 1:
            return {
                "status": "healthy",
                "timestamp": time.time(),
                "database": "connected",
                "message": "All systems operational"
            }
        else:
            return {
                "status": "unhealthy",
                "timestamp": time.time(),
                "database": "error",
                "message": "Database test failed"
            }
    except Exception as e:
        return {
            "status": "unhealthy",
            "timestamp": time.time(),
            "database": "error",
            "message": f"Database connection failed: {str(e)}"
        }

@router.get("/ping")
async def ping():
    """Simple ping endpoint for keep-alive"""
    return {
        "status": "pong",
        "timestamp": time.time()
    }

class KeepAlive:
    """Keep-alive service to prevent Railway from sleeping"""
    
    def __init__(self, app_url: str = None):
        self.app_url = app_url or os.getenv("RAILWAY_PUBLIC_DOMAIN", "http://localhost:8000")
        self.running = False
    
    async def ping_self(self):
        """Ping the app to keep it alive"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"{self.app_url}/ping", timeout=10) as response:
                    if response.status == 200:
                        print(f"✅ Keep-alive ping successful: {time.time()}")
                    else:
                        print(f"⚠️ Keep-alive ping failed: {response.status}")
        except Exception as e:
            print(f"❌ Keep-alive ping error: {e}")
    
    async def start_keep_alive(self, interval_minutes: int = 10):
        """Start keep-alive service"""
        if self.running:
            return
        
        self.running = True
        print(f"🚀 Starting keep-alive service (every {interval_minutes} minutes)")
        
        while self.running:
            await self.ping_self()
            await asyncio.sleep(interval_minutes * 60)
    
    def stop_keep_alive(self):
        """Stop keep-alive service"""
        self.running = False
        print("🛑 Keep-alive service stopped")

# Global keep-alive instance
keep_alive = KeepAlive()

async def start_keep_alive_service():
    """Start the keep-alive service in background"""
    # Only start if we're on Railway (not local development)
    if os.getenv("RAILWAY_ENVIRONMENT"):
        asyncio.create_task(keep_alive.start_keep_alive(interval_minutes=10))
        print("🚀 Keep-alive service started for Railway")
    else:
        print("ℹ️ Keep-alive service skipped (local development)")

def stop_keep_alive_service():
    """Stop the keep-alive service"""
    keep_alive.stop_keep_alive()
