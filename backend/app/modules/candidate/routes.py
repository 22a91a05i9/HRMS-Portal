from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import GenericPayload, data_or_404, save_data
from .auth_service import login_user, request_password_reset, reset_password, signup_user
from .schemas import AuthRequest, ForgotPasswordRequest, ResetPasswordRequest


router = APIRouter(tags=["candidate"])


@router.post("/api/auth/login")
def login(payload: AuthRequest, db: Session = Depends(get_db)) -> dict:
    return login_user(payload, db)


@router.post("/api/auth/signup")
def signup(payload: AuthRequest, db: Session = Depends(get_db)) -> dict:
    return signup_user(payload, db)


@router.post("/api/v1/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict:
    return request_password_reset(payload, db)


@router.post("/api/v1/auth/reset-password")
def reset_password_v1(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> dict:
    return reset_password(payload, db)


@router.get("/api/candidate/dashboard")
def candidate_dashboard(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "candidate_dashboard")


@router.get("/api/candidate/onboarding")
def candidate_onboarding(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "candidate_onboarding")


@router.post("/api/candidate/onboarding/save")
def save_candidate_onboarding(payload: GenericPayload, db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "candidate_onboarding")
    data["lastSaved"] = {
        "savedAt": datetime.now(timezone.utc).isoformat(),
        **payload.data,
    }
    return save_data(db, "candidate_onboarding", data)


@router.get("/api/candidate/offer-review")
def candidate_offer_review(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "candidate_offer_review")


@router.post("/api/candidate/offer-review/submit")
def submit_candidate_offer_review(payload: GenericPayload, db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "candidate_offer_review")
    data["lastSubmission"] = {
        "submittedAt": datetime.now(timezone.utc).isoformat(),
        **payload.data,
    }
    return save_data(db, "candidate_offer_review", data)
