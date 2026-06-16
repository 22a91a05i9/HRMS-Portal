from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import GenericPayload, data_or_404, save_data


router = APIRouter(tags=["leave"])


@router.get("/api/leave")
def leave_management(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "leave_management")


@router.post("/api/leave/apply")
def apply_leave(payload: GenericPayload, db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "leave_management")
    requests = data.setdefault("leaveRequests", [])
    requests.insert(0, {"id": len(requests) + 1, "status": "Pending", **payload.data})
    return save_data(db, "leave_management", data)


@router.get("/api/leave/approvals")
def leave_approvals(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "leave_approvals")
