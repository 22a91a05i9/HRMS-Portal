import json
from pathlib import Path

from sqlalchemy.orm import Session

from .database import (
    AppSetting,
    AttendanceRecord,
    Department,
    Designation,
    EarningsArrear,
    Employee,
    EmployeeBankAccount,
    EmployeeCertification,
    EmployeeCompensation,
    EmployeeDocument,
    EmployeeEmploymentProfile,
    EmployeeFamilyMember,
    EmployeeKycDocument,
    EmployeePersonalProfile,
    KycCompliance,
    LeaveBalance,
    LeaveRequest,
    LeaveType,
    LoanAdvance,
    Payslip,
    PortalData,
    ReimbursementClaim,
    StatutoryContribution,
    TaxDeclaration,
    TimesheetPeriod,
    WeeklySchedule,
)


ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "frontend" / "src" / "data"

DATA_FILES = {
    "candidate_dashboard": "candidate-dashboard.json",
    "candidate_onboarding": "candidate-flow.json",
    "candidate_offer_review": "candidate-offer-review.json",
    "employee_dashboard": "employee-dashboard.json",
    "employee_profile": "employee-personal-info.json",
    "personal_info": "personal-info.json",
    "employment_info": "employment-info.json",
    "bank_kyc": "employee-payroll-bank-kyc.json",
    "attendance": "attendance-data.json",
    "leave_management": "leave-management.json",
    "leave_approvals": "leave-approvals.json",
    "time_sheet": "time-sheet.json",
    "payroll_dashboard": "payroll-dashboard.json",
    "payroll_portal": "employee-payroll-portal.json",
    "pay_slips": "employee-payroll-payslips.json",
    "earnings_arrears": "employee-payroll-earnings.json",
    "loans_advances": "employee-payroll-loans.json",
    "payroll_admin": "payroll-admin.json",
    "reimbursements": "employee-payroll-reimbursements.json",
    "pf_esi": "employee-payroll-statutory.json",
    "it_declaration": "employee-payroll-it-declaration.json",
}


def load_json(file_name: str) -> dict:
    with (DATA_DIR / file_name).open("r", encoding="utf-8") as file:
        return json.load(file)


def seed_portal_data(db: Session) -> None:
    for key, file_name in DATA_FILES.items():
        exists = db.get(PortalData, key)
        if exists:
            continue
        db.add(PortalData(key=key, payload=load_json(file_name)))
    db.commit()


def get_or_create_department(db: Session, name: str | None) -> Department | None:
    if not name:
        return None
    department = db.query(Department).filter(Department.name == name).one_or_none()
    if department:
        return department
    department = Department(name=name)
    db.add(department)
    db.flush()
    return department


def get_or_create_designation(db: Session, title: str | None) -> Designation | None:
    if not title:
        return None
    designation = db.query(Designation).filter(Designation.title == title).one_or_none()
    if designation:
        return designation
    designation = Designation(title=title)
    db.add(designation)
    db.flush()
    return designation


def get_or_create_leave_type(db: Session, name: str, color: str | None = None) -> LeaveType:
    leave_type = db.query(LeaveType).filter(LeaveType.name == name).one_or_none()
    if leave_type:
        if color and not leave_type.color:
            leave_type.color = color
        return leave_type
    leave_type = LeaveType(name=name, color=color)
    db.add(leave_type)
    db.flush()
    return leave_type


def seed_employee_master_data(db: Session) -> Employee:
    personal_data = load_json("personal-info.json")
    employment_data = load_json("employment-info.json")
    bank_data = load_json("employee-payroll-bank-kyc.json")

    personal_info = personal_data.get("personalInfo", {})
    contact_info = personal_data.get("contactInfo", {})
    employment_info = employment_data.get("employmentInfo", {})
    employee_code = str(employment_info.get("employeeId") or "EMP-1001").lstrip("#")
    work_email = contact_info.get("email") or "sanjana@company.com"

    employee = db.query(Employee).filter(Employee.employee_code == employee_code).one_or_none()
    if not employee:
        employee = Employee(
            employee_code=employee_code,
            full_name=personal_info.get("fullName") or bank_data.get("employee", {}).get("name") or "Sanjana",
            work_email=work_email,
            phone=contact_info.get("phone"),
        )
        db.add(employee)
        db.flush()

    if not db.query(EmployeePersonalProfile).filter(EmployeePersonalProfile.employee_id == employee.id).one_or_none():
        emergency = personal_data.get("emergencyContact", {})
        db.add(
            EmployeePersonalProfile(
                employee_id=employee.id,
                date_of_birth=personal_info.get("dateOfBirth"),
                gender=personal_info.get("gender"),
                blood_group=personal_info.get("bloodGroup"),
                marital_status=personal_info.get("maritalStatus"),
                nationality=personal_info.get("nationality"),
                address=contact_info.get("address"),
                emergency_contact_name=emergency.get("name"),
                emergency_contact_relationship=emergency.get("relationship"),
                emergency_contact_phone=emergency.get("phone"),
            )
        )

    if not db.query(EmployeeFamilyMember).filter(EmployeeFamilyMember.employee_id == employee.id).first():
        for member in personal_data.get("familyDetails", {}).get("family", []):
            db.add(
                EmployeeFamilyMember(
                    employee_id=employee.id,
                    name=member.get("name") or "Unknown",
                    relationship=member.get("relationship") or "Family",
                    date_of_birth=member.get("dob"),
                )
            )

    if not db.query(EmployeeDocument).filter(EmployeeDocument.employee_id == employee.id).first():
        for document in personal_data.get("documents", []):
            db.add(
                EmployeeDocument(
                    employee_id=employee.id,
                    document_type=document.get("type") or "Document",
                    document_number=document.get("number"),
                    expiry_date=document.get("expiryDate"),
                    status=document.get("status") or "Pending",
                )
            )

    department = get_or_create_department(db, employment_info.get("department"))
    designation = get_or_create_designation(db, employment_info.get("designation"))
    if not db.query(EmployeeEmploymentProfile).filter(EmployeeEmploymentProfile.employee_id == employee.id).one_or_none():
        location = employment_data.get("workLocation", {})
        rating = employment_data.get("performanceRating", {})
        db.add(
            EmployeeEmploymentProfile(
                employee_id=employee.id,
                department_id=department.id if department else None,
                designation_id=designation.id if designation else None,
                joining_date=employment_info.get("joiningDate"),
                employment_type=employment_info.get("employmentType"),
                reporting_manager=employment_info.get("reportingManager"),
                work_location=location.get("primary"),
                work_address=location.get("address"),
                last_rating=rating.get("lastRating"),
                rating_date=rating.get("ratingDate"),
            )
        )

    if not db.query(EmployeeCompensation).filter(EmployeeCompensation.employee_id == employee.id).first():
        compensation = employment_data.get("compensation", {})
        db.add(
            EmployeeCompensation(
                employee_id=employee.id,
                ctc=compensation.get("ctc"),
                base_salary=compensation.get("baseSalary"),
                hra=compensation.get("hra"),
                da=compensation.get("da"),
                gross_salary=compensation.get("grossSalary"),
            )
        )

    if not db.query(EmployeeCertification).filter(EmployeeCertification.employee_id == employee.id).first():
        for certification in employment_data.get("certifications", []):
            db.add(
                EmployeeCertification(
                    employee_id=employee.id,
                    title=certification.get("title") or "Certification",
                    issuer=certification.get("issuer"),
                    issue_date=certification.get("issueDate"),
                    expiry_date=certification.get("expiryDate"),
                )
            )

    if not db.query(EmployeeBankAccount).filter(EmployeeBankAccount.employee_id == employee.id).one_or_none():
        bank = bank_data.get("bankDetails", {})
        db.add(
            EmployeeBankAccount(
                employee_id=employee.id,
                bank_name=bank.get("bankName"),
                account_holder_name=bank.get("accountHolderName"),
                account_number=bank.get("accountNumber"),
                ifsc_code=bank.get("ifscCode"),
                account_type=bank.get("accountType"),
                account_status=bank.get("accountStatus"),
                verification_status=bank.get("verificationStatus"),
                verified_date=bank.get("verifiedDate"),
            )
        )

    if not db.query(EmployeeKycDocument).filter(EmployeeKycDocument.employee_id == employee.id).first():
        for document_type, document in bank_data.get("kycDocuments", {}).items():
            db.add(
                EmployeeKycDocument(
                    employee_id=employee.id,
                    document_type=document_type,
                    document_number=document.get("number"),
                    status=document.get("status"),
                    expiry_date=document.get("expiryDate"),
                    uploaded_date=document.get("uploadedDate"),
                )
            )

    if not db.query(KycCompliance).filter(KycCompliance.employee_id == employee.id).one_or_none():
        compliance = bank_data.get("kycCompliance", {})
        db.add(
            KycCompliance(
                employee_id=employee.id,
                overall_status=compliance.get("overallStatus"),
                last_updated=compliance.get("lastUpdated"),
                next_review_date=compliance.get("nextReviewDate"),
                remarks=compliance.get("remarks"),
            )
        )

    db.flush()
    return employee


def seed_attendance(db: Session, employee: Employee) -> None:
    if db.query(AttendanceRecord).filter(AttendanceRecord.employee_id == employee.id).first():
        return
    attendance = load_json("attendance-data.json")
    for week in attendance.get("attendanceByWeek", []):
        for day in week.get("days", []):
            db.add(
                AttendanceRecord(
                    employee_id=employee.id,
                    attendance_date=day.get("date") or week.get("week") or "Unknown",
                    day_name=day.get("day"),
                    status=day.get("status") or "Present",
                )
            )
    for item in attendance.get("recentAttendance", []):
        db.add(
            AttendanceRecord(
                employee_id=employee.id,
                attendance_date=item.get("date") or "Recent",
                status="Present",
                check_in=item.get("checkIn"),
                check_out=item.get("checkOut"),
                duration=item.get("duration"),
            )
        )


def seed_leave(db: Session, employee: Employee) -> None:
    leave_data = load_json("leave-management.json")
    if not db.query(LeaveBalance).filter(LeaveBalance.employee_id == employee.id).first():
        for balance in leave_data.get("leaveBalance", []):
            leave_type = get_or_create_leave_type(db, balance.get("leaveType") or "Leave", balance.get("color"))
            db.add(
                LeaveBalance(
                    employee_id=employee.id,
                    leave_type_id=leave_type.id,
                    balance=float(balance.get("balance") or 0),
                    used=float(balance.get("used") or 0),
                    total=float(balance.get("total") or 0),
                )
            )
    if not db.query(LeaveRequest).filter(LeaveRequest.employee_id == employee.id).first():
        for request in leave_data.get("leaveRequests", []):
            db.add(
                LeaveRequest(
                    employee_id=employee.id,
                    request_code=request.get("requestId"),
                    leave_type=request.get("type") or "Leave",
                    from_date=request.get("fromDate"),
                    to_date=request.get("toDate"),
                    days=float(request.get("days") or 0),
                    applied_on=request.get("appliedOn"),
                    status=request.get("status") or "Pending",
                    reason=request.get("reason"),
                    manager_comment=request.get("managerComment"),
                )
            )
    if not db.query(WeeklySchedule).filter(WeeklySchedule.employee_id == employee.id).first():
        for day in leave_data.get("weeklySchedule", []):
            db.add(
                WeeklySchedule(
                    employee_id=employee.id,
                    day_name=day.get("day") or "Day",
                    status=day.get("status") or "Working",
                )
            )


def seed_timesheets(db: Session, employee: Employee) -> None:
    if db.query(TimesheetPeriod).filter(TimesheetPeriod.employee_id == employee.id).first():
        return
    time_sheet = load_json("time-sheet.json")
    for row in time_sheet.get("history", {}).get("rows", []):
        db.add(
            TimesheetPeriod(
                employee_id=employee.id,
                period=row.get("period") or "Period",
                submitted_on=row.get("submittedOn"),
                total_hours=row.get("hours"),
                status=row.get("status") or "Submitted",
            )
        )


def seed_payroll(db: Session, employee: Employee) -> None:
    if not db.query(Payslip).filter(Payslip.employee_id == employee.id).first():
        for payslip in load_json("employee-payroll-payslips.json").get("payslips", []):
            db.add(
                Payslip(
                    employee_id=employee.id,
                    month=payslip.get("month") or "Month",
                    gross_pay=str(payslip.get("earnings", {}).get("totalEarnings", "")),
                    deductions=str(payslip.get("deductions", {}).get("totalDeductions", "")),
                    net_pay=str(payslip.get("netPay", "")),
                    status=payslip.get("status") or "Generated",
                    download_url=payslip.get("downloadUrl"),
                )
            )

    if not db.query(EarningsArrear).filter(EarningsArrear.employee_id == employee.id).first():
        earnings = load_json("employee-payroll-earnings.json")
        for item in earnings.get("earnings", []) + earnings.get("arrears", []):
            db.add(
                EarningsArrear(
                    employee_id=employee.id,
                    component=item.get("type") or item.get("component") or "Earning",
                    amount=str(item.get("amount", "")),
                    effective_month=item.get("month"),
                    status=item.get("status") or "Pending",
                )
            )

    if not db.query(LoanAdvance).filter(LoanAdvance.employee_id == employee.id).first():
        loan_data = load_json("employee-payroll-loans.json")
        for loan in loan_data.get("loans", []) + loan_data.get("loanApplications", []):
            db.add(
                LoanAdvance(
                    employee_id=employee.id,
                    loan_type=loan.get("loanType") or "Loan",
                    amount=str(loan.get("amount", "")),
                    outstanding_amount=str(loan.get("remainingBalance", "")),
                    emi=str(loan.get("monthlyEMI", "")),
                    status=loan.get("status") or "Active",
                )
            )

    if not db.query(ReimbursementClaim).filter(ReimbursementClaim.employee_id == employee.id).first():
        for claim in load_json("employee-payroll-reimbursements.json").get("reimbursements", []):
            db.add(
                ReimbursementClaim(
                    employee_id=employee.id,
                    claim_type=claim.get("category") or "Claim",
                    amount=str(claim.get("amount", "")),
                    submitted_on=claim.get("date"),
                    status=claim.get("status") or "Pending",
                    notes=claim.get("description"),
                )
            )

    if not db.query(StatutoryContribution).filter(StatutoryContribution.employee_id == employee.id).first():
        statutory = load_json("employee-payroll-statutory.json")
        for contribution_type, details in (("PF", statutory.get("pfDetails", {})), ("ESI", statutory.get("esiDetails", {}))):
            contribution = details.get("contribution", {})
            db.add(
                StatutoryContribution(
                    employee_id=employee.id,
                    contribution_type=contribution_type,
                    employee_amount=str(contribution.get("employeeContribution", "")),
                    employer_amount=str(contribution.get("employerContribution", "")),
                    period_label=details.get("enrollmentDate"),
                    status=details.get("memberStatus") or "Active",
                )
            )

    if not db.query(TaxDeclaration).filter(TaxDeclaration.employee_id == employee.id).first():
        tax_data = load_json("employee-payroll-it-declaration.json")
        declaration = tax_data.get("itDeclaration", {})
        db.add(
            TaxDeclaration(
                employee_id=employee.id,
                financial_year=declaration.get("assessmentYear") or "2024-25",
                declared_amount=str(tax_data.get("expectedIncome", {}).get("totalExpectedIncome", "")),
                approved_amount=str(tax_data.get("taxEstimate", {}).get("estimatedTaxableIncome", "")),
                status=declaration.get("declarationStatus") or "Draft",
                payload=tax_data,
            )
        )


def seed_app_settings(db: Session) -> None:
    if db.get(AppSetting, "screen_registry"):
        return
    for key, file_name in {
        "screen_registry": "screen-registry.json",
        "ui_data": "ui-data.json",
        "geo_data": "geo-data.json",
    }.items():
        db.add(AppSetting(key=key, value=load_json(file_name)))


def seed_normalized_data(db: Session) -> None:
    employee = seed_employee_master_data(db)
    seed_attendance(db, employee)
    seed_leave(db, employee)
    seed_timesheets(db, employee)
    seed_payroll(db, employee)
    seed_app_settings(db)
    db.commit()
