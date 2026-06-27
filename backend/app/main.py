"""SportsLive FastAPI application entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine
from .routers import admin, auth, chat, matches, streaming, subscriptions
from .seed import seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables and seed initial data on startup.
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Live sports streaming platform — bridging on-ground events to thousands of viewers.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(matches.router)
app.include_router(subscriptions.router)
app.include_router(chat.router)
app.include_router(streaming.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "service": settings.app_name, "env": settings.environment}


@app.get("/", tags=["health"])
def root():
    return {"message": "SportsLive API", "docs": "/docs"}
