from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import create_tables, get_db
from .modules.candidate.routes import router as candidate_router
from .seed import seed_normalized_data, seed_portal_data
from .settings import get_settings


settings = get_settings()
app = FastAPI(title="HRMS Portal API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.csv(settings.frontend_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(candidate_router)


@app.on_event("startup")
def startup() -> None:
    create_tables()
    db = next(get_db())
    try:
        seed_portal_data(db)
        seed_normalized_data(db)
    finally:
        db.close()


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}
