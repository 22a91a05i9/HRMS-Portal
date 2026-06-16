from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import GenericPayload, data_or_404, save_data


router = APIRouter(tags=["compliance"])


@router.get("/api/compliance/pf-esi")
def pf_esi(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "pf_esi")


@router.get("/api/tax/it-declaration")
def it_declaration(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "it_declaration")


@router.post("/api/tax/it-declaration/submit")
def submit_it_declaration(payload: GenericPayload, db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "it_declaration")
    data["lastSubmission"] = {"submittedAt": datetime.now(timezone.utc).isoformat(), **payload.data}
    return save_data(db, "it_declaration", data)
