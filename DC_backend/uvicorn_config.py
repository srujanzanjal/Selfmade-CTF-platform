"""
Production-optimized Uvicorn configuration
"""

import multiprocessing
import os

# Get number of CPU cores
workers = min(multiprocessing.cpu_count(), 4)  # Cap at 4 for free hosting

# Uvicorn configuration for maximum performance
uvicorn_config = {
    "host": "0.0.0.0",
    "port": int(os.getenv("PORT", 8000)),
    "workers": workers,
    "worker_class": "uvicorn.workers.UvicornWorker",
    "worker_connections": 1000,
    "max_requests": 1000,
    "max_requests_jitter": 100,
    "timeout_keep_alive": 5,
    "timeout_graceful_shutdown": 30,
    "keepalive": 2,
    "backlog": 2048,
    "limit_concurrency": 1000,
    "limit_max_requests": 1000,
    "preload_app": True,
    "reload": False,
    "access_log": False,  # Disable access logs for performance
    "log_level": "warning",  # Reduce log verbosity
}

# Gunicorn configuration (alternative)
gunicorn_config = {
    "bind": f"0.0.0.0:{os.getenv('PORT', 8000)}",
    "workers": workers,
    "worker_class": "uvicorn.workers.UvicornWorker",
    "worker_connections": 1000,
    "max_requests": 1000,
    "max_requests_jitter": 100,
    "timeout": 30,
    "keepalive": 2,
    "backlog": 2048,
    "preload_app": True,
    "access_logfile": "-",
    "error_logfile": "-",
    "loglevel": "warning",
    "access_log_format": '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s',
}

print(f"🚀 Optimized for {workers} workers")
print(f"🔧 Configuration: {uvicorn_config}")
