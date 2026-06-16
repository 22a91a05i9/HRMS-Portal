from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import data_or_404


router = APIRouter(tags=["employee"])


@router.get("/api/dashboard/employee")
def employee_dashboard(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "employee_dashboard")


@router.get("/api/employee/profile")
def employee_profile(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "employee_profile")


@router.get("/api/employee/personal-info")
def personal_info(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "personal_info")


@router.get("/api/employee/employment-info")
def employment_info(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "employment_info")


@router.get("/api/employee/bank-kyc")
def bank_kyc(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "bank_kyc")
