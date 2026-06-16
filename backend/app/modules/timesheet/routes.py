from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import GenericPayload, data_or_404, save_data


router = APIRouter(tags=["timesheet"])


@router.get("/api/timesheet")
def time_sheet(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "time_sheet")


@router.post("/api/timesheet/submit")
def submit_timesheet(payload: GenericPayload, db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "time_sheet")
    data.setdefault("savedEntries", []).insert(0, {"submittedAt": datetime.now(timezone.utc).isoformat(), **payload.data})
    return save_data(db, "time_sheet", data)
