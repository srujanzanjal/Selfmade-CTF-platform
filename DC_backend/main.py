from fastapi import FastAPI, WebSocket, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import routers
from routers import auth, users, questions, leaderboard, meta, admin
from websocket import websocket_endpoint, broadcast_solve_event, broadcast_meta_event, broadcast_hint_event
from database import engine
from models import Base
from health import router as health_router, start_keep_alive_service, stop_keep_alive_service

# Create tables
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    # Start keep-alive service for free hosting
    await start_keep_alive_service()
    
    # Start Supabase sync
    from supabase_sync import start_supabase_sync
    await start_supabase_sync(app)
    
    yield
    
    # Stop keep-alive service
    stop_keep_alive_service()

app = FastAPI(
    title="Cipher Hunt API",
    description="Backend API for the Cipher Hunt CTF platform",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(questions.router)
app.include_router(leaderboard.router)
app.include_router(meta.router)
app.include_router(admin.router)
app.include_router(health_router)

# WebSocket endpoint
@app.websocket("/ws/leaderboard")
async def websocket_route(websocket: WebSocket, token: str = None):
    await websocket_endpoint(websocket, token)

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Cipher Hunt API is running!"}

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# Competition status (public endpoint)
@app.get("/competition/status")
async def competition_status():
    from database import SessionLocal
    from models import Competition
    
    db = SessionLocal()
    try:
        comp = db.query(Competition).first()
        is_active = comp.is_active if comp else True
        return {"is_active": is_active}
    finally:
        db.close()

# Make broadcast functions available for import
app.broadcast_solve_event = broadcast_solve_event
app.broadcast_meta_event = broadcast_meta_event
app.broadcast_hint_event = broadcast_hint_event

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
