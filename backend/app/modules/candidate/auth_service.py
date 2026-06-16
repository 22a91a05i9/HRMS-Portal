import logging
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from urllib.parse import quote_plus

from fastapi import HTTPException
from sqlalchemy.orm import Session

from ...database import User, ensure_user_reset_columns
from ...settings import get_settings
from .schemas import AuthRequest, ForgotPasswordRequest, ResetPasswordRequest


settings = get_settings()
logger = logging.getLogger("hrms.backend.candidate.auth")


def display_name_from_email(email: str) -> str:
    local_part = email.split("@", 1)[0]
    words = local_part.replace(".", " ").replace("_", " ").replace("-", " ").split()
    return " ".join(word.capitalize() for word in words) or "HRMS User"


def domain_matches(domain: str, allowed: list[str]) -> bool:
    return any(domain == item or domain.endswith(f".{item}") for item in allowed)


def resolve_user(email: str) -> tuple[str, str]:
    domain = email.rsplit("@", 1)[-1].lower().strip("@.")
    if domain_matches(domain, settings.csv(settings.hr_email_domains)):
        return "hr", "hr-dashboard"
    if domain_matches(domain, settings.csv(settings.company_email_domains)):
        return "employee", "employee-dashboard"
    if domain_matches(domain, settings.csv(settings.personal_email_domains)):
        return "candidate", "candidate-dashboard"
    return "employee", "employee-dashboard"


def _looks_like_placeholder(value: str) -> bool:
    normalized = value.strip().lower()
    placeholder_values = {
        "",
        "your_email@gmail.com",
        "your_gmail_app_password",
        "your_email",
        "your_password",
        "changeme",
        "change_me",
        "placeholder",
        "replace_me",
    }
    return normalized in placeholder_values or normalized.startswith("your_") or normalized.startswith("change")


def reset_token_expiry() -> datetime:
    return datetime.utcnow() + timedelta(minutes=30)


def reset_token_has_expired(expires_at: datetime | None) -> bool:
    if expires_at is None:
        return True
    if expires_at.tzinfo is not None:
        expires_at = expires_at.astimezone(timezone.utc).replace(tzinfo=None)
    return datetime.utcnow() > expires_at


def send_password_reset_email(email: str, token: str) -> None:
    smtp_user = settings.smtp_user.strip()
    smtp_password = settings.smtp_password.strip().replace(" ", "")
    smtp_from = settings.smtp_from.strip() or smtp_user
    if "gmail.com" in settings.smtp_host.lower() and smtp_from.lower() != smtp_user.lower():
        logger.warning("SMTP_FROM differs from SMTP_USER for Gmail; using SMTP_USER as sender.")
        smtp_from = smtp_user

    if not smtp_user or not smtp_password:
        logger.warning("Password reset email skipped because SMTP_USER or SMTP_PASSWORD is empty.")
        return

    if _looks_like_placeholder(smtp_user) or _looks_like_placeholder(smtp_password):
        logger.warning("Password reset email skipped because SMTP settings still look like placeholders.")
        return

    frontend_origins = settings.csv(settings.frontend_origins)
    frontend_origin = frontend_origins[0] if frontend_origins else "http://localhost:5173"
    reset_link = f"{frontend_origin}/reset-password.html?email={quote_plus(email)}&token={quote_plus(token)}"

    message = EmailMessage()
    message["Subject"] = "HRMS Portal Password Reset"
    message["From"] = smtp_from
    message["To"] = email
    message.set_content(
        "Hello,\n\n"
        "We received a request to reset your HRMS Portal password.\n"
        f"Use the link below to continue: {reset_link}\n\n"
        "This link is valid for 30 minutes.\n\n"
        "If you did not request this change, you can safely ignore this email."
    )

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_user, smtp_password)
            server.send_message(message)
            logger.info("Password reset email sent to %s", email)
    except (smtplib.SMTPException, OSError, ValueError) as exc:
        logger.warning("Password reset email could not be sent: %s", exc)


def login_user(payload: AuthRequest, db: Session) -> dict:
    email = payload.email.lower()
    role, default_view = resolve_user(email)
    user = db.query(User).filter(User.email == email).one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found. Please sign up first.")
    if user.password and payload.password != user.password:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    user.role = role
    user.default_view = default_view
    if payload.name:
        user.display_name = payload.name
    db.commit()
    return {
        "email": user.email,
        "displayName": user.display_name,
        "role": user.role,
        "defaultView": user.default_view,
        "token": f"dev-token-{user.id}",
    }


def signup_user(payload: AuthRequest, db: Session) -> dict:
    email = payload.email.lower()
    role, default_view = resolve_user(email)
    user = db.query(User).filter(User.email == email).one_or_none()
    if user:
        raise HTTPException(status_code=409, detail="Account already exists. Please sign in.")
    user = User(
        email=email,
        display_name=payload.name or display_name_from_email(email),
        role=role,
        default_view=default_view,
        password=payload.password,
    )
    db.add(user)
    db.commit()
    return {
        "email": user.email,
        "displayName": user.display_name,
        "role": user.role,
        "defaultView": user.default_view,
        "token": f"dev-token-{user.id}",
    }


def request_password_reset(payload: ForgotPasswordRequest, db: Session) -> dict:
    try:
        ensure_user_reset_columns()
        email = payload.email.lower()
        user = db.query(User).filter(User.email == email).one_or_none()

        if user:
            token = secrets.token_urlsafe(32)
            user.reset_token = token
            user.reset_token_expires_at = reset_token_expiry()
            db.commit()
            try:
                send_password_reset_email(email, token)
            except Exception:
                logger.exception("Password reset email delivery failed for %s", email)
        else:
            logger.info("Password reset requested for non-existing account: %s", email)

        return {"message": "If the email exists, a password reset link has been sent."}
    except Exception:
        db.rollback()
        logger.exception("Forgot password request failed")
        return {"message": "If the email exists, a password reset link has been sent."}


def reset_password(payload: ResetPasswordRequest, db: Session) -> dict:
    try:
        ensure_user_reset_columns()

        if not payload.new_password or len(payload.new_password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

        if payload.new_password != payload.confirm_password:
            raise HTTPException(status_code=400, detail="Passwords do not match.")

        user = db.query(User).filter(User.reset_token == payload.token).one_or_none()

        if not user or not user.reset_token:
            raise HTTPException(status_code=400, detail="Invalid or expired reset token.")

        if reset_token_has_expired(user.reset_token_expires_at):
            raise HTTPException(status_code=400, detail="Reset link has expired. Please request a new one.")

        user.password = payload.new_password
        user.reset_token = None
        user.reset_token_expires_at = None
        db.commit()

        return {"message": "Password reset successful"}
    except HTTPException:
        raise
    except Exception:
        logger.exception("Reset password request failed")
        raise HTTPException(status_code=500, detail="Password reset could not be completed right now. Please try again later.")
