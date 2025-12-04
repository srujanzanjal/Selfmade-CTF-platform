"""
Rate limiting middleware for handling 40+ concurrent teams
"""

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
import time
from collections import defaultdict, deque
from typing import Dict, Deque
import asyncio

class RateLimiter:
    def __init__(self):
        # Store request timestamps per IP
        self.requests: Dict[str, Deque[float]] = defaultdict(lambda: deque())
        # Rate limits per endpoint (optimized for 20 teams)
        self.limits = {
            "/leaderboard": {"requests": 15, "window": 60},  # 15 requests per minute (more generous)
            "/questions": {"requests": 30, "window": 60},    # 30 requests per minute
            "/me": {"requests": 50, "window": 60},           # 50 requests per minute
            "/auth/login": {"requests": 10, "window": 60},   # 10 login attempts per minute
            "/auth/register": {"requests": 5, "window": 60}, # 5 registrations per minute
        }
        # Default rate limit (more generous for 20 teams)
        self.default_limit = {"requests": 80, "window": 60}  # 80 requests per minute
    
    def get_client_ip(self, request: Request) -> str:
        """Get client IP address"""
        # Check for forwarded IP first (for load balancers)
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
        
        # Check for real IP header
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip
        
        # Fallback to direct client IP
        return request.client.host if request.client else "unknown"
    
    def is_rate_limited(self, client_ip: str, endpoint: str) -> bool:
        """Check if client is rate limited for specific endpoint"""
        current_time = time.time()
        
        # Get rate limit for endpoint or use default
        limit_config = self.limits.get(endpoint, self.default_limit)
        max_requests = limit_config["requests"]
        window_seconds = limit_config["window"]
        
        # Get request history for this IP
        request_times = self.requests[client_ip]
        
        # Remove old requests outside the window
        while request_times and current_time - request_times[0] > window_seconds:
            request_times.popleft()
        
        # Check if limit exceeded
        if len(request_times) >= max_requests:
            return True
        
        # Add current request
        request_times.append(current_time)
        return False
    
    def get_retry_after(self, client_ip: str, endpoint: str) -> int:
        """Get seconds until rate limit resets"""
        current_time = time.time()
        limit_config = self.limits.get(endpoint, self.default_limit)
        window_seconds = limit_config["window"]
        
        request_times = self.requests[client_ip]
        if not request_times:
            return 0
        
        # Find oldest request in window
        oldest_request = request_times[0]
        reset_time = oldest_request + window_seconds
        return max(0, int(reset_time - current_time))

# Global rate limiter instance
rate_limiter = RateLimiter()

def check_rate_limit(request: Request, endpoint: str = None):
    """Check rate limit for request"""
    if endpoint is None:
        endpoint = request.url.path
    
    client_ip = rate_limiter.get_client_ip(request)
    
    if rate_limiter.is_rate_limited(client_ip, endpoint):
        retry_after = rate_limiter.get_retry_after(client_ip, endpoint)
        raise HTTPException(
            status_code=429,
            detail={
                "error": "Rate limit exceeded",
                "retry_after": retry_after,
                "message": f"Too many requests. Try again in {retry_after} seconds."
            }
        )

# Rate limiting decorator
def rate_limit(endpoint: str = None):
    """Decorator for rate limiting endpoints"""
    def decorator(func):
        async def wrapper(*args, **kwargs):
            # Find request object in args
            request = None
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
            
            if request:
                check_rate_limit(request, endpoint)
            
            return await func(*args, **kwargs)
        return wrapper
    return decorator
