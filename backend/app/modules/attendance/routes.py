from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import data_or_404, save_data


router = APIRouter(tags=["attendance"])


@router.get("/api/attendance")
def attendance(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "attendance")


@router.post("/api/attendance/mark")
def mark_attendance(db: Session = Depends(get_db)) -> dict:
    data = data_or_404(db, "attendance")
    summary = data.setdefault("summary", {})
    total_days = int(summary.get("totalDays") or 0)
    present = min(total_days or 999, int(summary.get("present") or 0) + 1)
    summary["present"] = present
    summary["attendancePercentage"] = round((present / total_days) * 100) if total_days else 0
    data.setdefault("recentAttendance", []).insert(0, {"date": "Today", "checkIn": "09:00 AM", "checkOut": "--", "duration": "In Progress"})
    return save_data(db, "attendance", data)
