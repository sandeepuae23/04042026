from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.services.auth_service import hash_password
from app.routers.deps import require_admin
import csv
import io

router = APIRouter(prefix="/bulk", tags=["Bulk Operations"])


@router.post("/import-users")
async def import_users(file: UploadFile = File(...), db: Session = Depends(get_db),
                       _=Depends(require_admin)):
    """Import users from CSV. Expected columns: name, email, password, role"""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be CSV")

    content = await file.read()
    reader = csv.DictReader(io.StringIO(content.decode('utf-8')))

    created = 0
    skipped = 0
    errors = []

    for i, row in enumerate(reader, start=2):
        name = row.get('name', '').strip()
        email = row.get('email', '').strip()
        password = row.get('password', '').strip()
        role = row.get('role', 'student').strip()

        if not name or not email:
            errors.append(f"Row {i}: missing name or email")
            continue
        if role not in ('student', 'admin', 'instructor'):
            role = 'student'
        if not password:
            password = 'changeme123'

        existing = db.query(User).filter(User.email == email).first()
        if existing:
            skipped += 1
            continue

        user = User(name=name, email=email, password=hash_password(password), role=role)
        db.add(user)
        created += 1

    db.commit()
    return {
        "created": created,
        "skipped": skipped,
        "errors": errors,
        "message": f"Imported {created} users, skipped {skipped} duplicates",
    }
