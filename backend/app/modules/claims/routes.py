from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import GenericPayload, data_or_404


router = APIRouter(tags=["claims"])


@router.get("/api/admin/claims/reimbursements")
@router.get("/api/claims/reimbursements")
def reimbursements(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "reimbursements")


@router.post("/api/claims/approve")
def approve_claim(payload: GenericPayload) -> dict:
    return {"status": "approved", **payload.data}
