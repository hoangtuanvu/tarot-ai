import io
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from PIL import Image as PilImage, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse
from app.core.security import get_password_hash

router = APIRouter()

# ── Constants ─────────────────────────────────────────────────────────────────

AVATAR_UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads" / "avatars"
AVATAR_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


# ── Legacy signup ─────────────────────────────────────────────────────────────

@router.post("/signup", response_model=UserResponse)
async def signup(user: UserCreate, db: AsyncSession = Depends(get_db)):
    # Check if user already exists
    result = await db.execute(select(User).where(User.email == user.email))
    existing_user = result.scalar_one_or_none()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create new user
    new_user = User(
        email=user.email,
        password_hash=get_password_hash(user.password),
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user


# ── Profile endpoints ─────────────────────────────────────────────────────────

class ProfileResponse(BaseModel):
    id: int
    email: str
    name: str | None
    avatar_url: str | None
    auth_provider: str


class UpdateProfileRequest(BaseModel):
    name: str | None = Field(default=None, max_length=120)


@router.get("/me", response_model=ProfileResponse)
async def get_my_profile(
    user_id: int | None = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return the authenticated user's profile."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return ProfileResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
        auth_provider=user.auth_provider,
    )


@router.put("/me", response_model=ProfileResponse)
async def update_my_profile(
    payload: UpdateProfileRequest,
    user_id: int | None = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Update the authenticated user's display name."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.name is not None:
        user.name = payload.name.strip() or None

    await db.commit()
    await db.refresh(user)
    return ProfileResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
        auth_provider=user.auth_provider,
    )


@router.post("/me/avatar", response_model=ProfileResponse)
async def upload_my_avatar(
    file: UploadFile = File(...),
    user_id: int | None = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Upload a new avatar for the authenticated user.

    Accepts JPEG, PNG, WebP, or GIF images up to 5 MB.
    Returns the updated profile with the new avatar_url.
    """
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if file.content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image type. Allowed: jpeg, png, webp, gif.",
        )

    contents = await file.read()
    if len(contents) > MAX_AVATAR_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image too large. Maximum size is 5 MB.",
        )

    # Process: validate, strip EXIF, center-crop to square, resize to 400×400, compress as JPEG
    try:
        img = PilImage.open(io.BytesIO(contents))
        img = ImageOps.exif_transpose(img)  # respect EXIF orientation then strip it
        img = img.convert("RGB")  # normalize (handles PNG/RGBA/GIF)
        # Center-crop to square
        w, h = img.size
        min_side = min(w, h)
        left = (w - min_side) // 2
        top = (h - min_side) // 2
        img = img.crop((left, top, left + min_side, top + min_side))
        # Resize to 400×400 with high-quality downsampling
        img = img.resize((400, 400), PilImage.LANCZOS)
        out_buf = io.BytesIO()
        img.save(out_buf, format="JPEG", quality=85, optimize=True)
        processed_bytes = out_buf.getvalue()
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="Invalid or corrupt image file.")

    # Always save as .jpg (we re-encoded to JPEG above)
    filename = f"{uuid.uuid4().hex}.jpg"
    dest = AVATAR_UPLOAD_DIR / filename

    dest.write_bytes(processed_bytes)

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Remove the old uploaded avatar (Google URLs are external — skip them)
    if user.avatar_url and user.avatar_url.startswith("/uploads/avatars/"):
        old_path = Path(__file__).resolve().parents[3] / user.avatar_url.lstrip("/")
        if old_path.exists():
            old_path.unlink(missing_ok=True)

    user.avatar_url = f"/uploads/avatars/{filename}"
    await db.commit()
    await db.refresh(user)
    return ProfileResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
        auth_provider=user.auth_provider,
    )


@router.delete("/me/avatar", response_model=ProfileResponse)
async def delete_my_avatar(
    user_id: int | None = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Remove the user's custom avatar and revert to initials display."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.avatar_url and user.avatar_url.startswith("/uploads/avatars/"):
        old_path = Path(__file__).resolve().parents[3] / user.avatar_url.lstrip("/")
        if old_path.exists():
            old_path.unlink(missing_ok=True)

    user.avatar_url = None
    await db.commit()
    return ProfileResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
        auth_provider=user.auth_provider,
    )

