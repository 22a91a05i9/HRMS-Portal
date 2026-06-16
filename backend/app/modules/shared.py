from typing import Any

from fastapi import HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import PortalData


class GenericPayload(BaseModel):
    data: dict[str, Any] = {}


def data_or_404(db: Session, key: str) -> dict:
    row = db.get(PortalData, key)
    if not row:
        raise HTTPException(status_code=404, detail=f"No data found for {key}")
    return row.payload


def save_data(db: Session, key: str, payload: dict) -> dict:
    row = db.get(PortalData, key)
    if row:
        row.payload = payload
    else:
        row = PortalData(key=key, payload=payload)
        db.add(row)
    db.commit()
    return row.payload
