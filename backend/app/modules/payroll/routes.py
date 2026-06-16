from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ..shared import data_or_404


router = APIRouter(tags=["payroll"])


@router.get("/api/payroll/dashboard")
def payroll_dashboard(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "payroll_dashboard")


@router.get("/api/payroll/employee-portal")
def payroll_portal(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "payroll_portal")


@router.get("/api/payroll/payslips")
def pay_slips(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "pay_slips")


@router.get("/api/payroll/earnings-arrears")
def earnings_arrears(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "earnings_arrears")


@router.get("/api/payroll/loans-advances")
def loans_advances(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "loans_advances")


@router.get("/api/admin/payroll/dashboard")
@router.get("/api/admin/payroll/overview")
@router.get("/api/admin/payroll/processing")
@router.get("/api/admin/payroll/reports")
@router.get("/api/admin/payroll/approvals")
def payroll_admin(db: Session = Depends(get_db)) -> dict:
    return data_or_404(db, "payroll_admin")
