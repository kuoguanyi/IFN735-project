"""
MediBridge – AI Healthcare Navigator
FastAPI Backend Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import chat, clinics, cost

app = FastAPI(
    title="MediBridge API",
    description="AI Healthcare Navigator for International Students in Australia",
    version="1.0.0",
)

# Allow React frontend (dev: localhost:3000, prod: your domain)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://your-frontend-domain.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router,    prefix="/api/chat",    tags=["Chat"])
app.include_router(clinics.router, prefix="/api/clinics", tags=["Clinics"])
app.include_router(cost.router,    prefix="/api/cost",    tags=["Cost"])


@app.get("/")
def health_check():
    return {"status": "ok", "service": "MediBridge API v1.0.0"}
