from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File,
    Form,
)
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, and_, func
from sqlalchemy.orm import selectinload
from typing import Optional
from datetime import datetime
import secrets
import os
from pathlib import Path
from uuid import uuid4
from loguru import logger
from app.core.config import settings

UPLOAD_DIR = Path(settings.UPLOAD_DIR)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

from app.db.models import get_db
from app.core.security import get_current_user_id
from app.models.community import (
    CommunityPost,
    CommunityReaction,
    CommunityComment,
    CommunityChallenge,
    ChallengeStat,
    SavedPost,
)
from app.schemas.community import (
    CommunityPostCreate,
    CommunityPostFeed,
    CommunityReactionCreate,
    CommunityCommentCreate,
    CommunityChallengeResponse,
    ChallengeProgressResponse,
)
from app.models.user import User

router = APIRouter()


def generate_pseudonym():
    """Generate consistent pseudonym from user_id or random"""
    adjectives = ["Yên", "Thanh", "Sáng", "Nên", "Mát", "Vui", "Tươi", "An"]
    nouns = ["Lá", "Cây", "Sao", "Mây", "Cỏ", "Hoa", "Sương", "Gió"]
    return f"{secrets.choice(adjectives)} {secrets.choice(nouns)}"


class CommunityService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_post(
        self,
        post_data: CommunityPostCreate,
        user_id: Optional[int] = None,
    ) -> CommunityPost:
        """Create anonymous or authenticated community post"""
        pseudonym = None
        if post_data.is_anonymous:
            pseudonym = "Ẩn danh"

        post = CommunityPost(
            user_id=user_id if not post_data.is_anonymous else None,
            post_type=post_data.post_type,
            title=post_data.title,
            content=post_data.content,
            is_anonymous=post_data.is_anonymous,
            pseudonym=pseudonym,
            category=post_data.category,
            mood=post_data.mood,
            tags=post_data.tags,
            images=post_data.images,  # Add this line
            is_approved=True,  # Auto-approve for now, can add moderation later
        )

        self.db.add(post)
        await self.db.commit()
        await self.db.refresh(post)
        return post

    async def get_feed(
        self,
        post_type: Optional[str] = None,
        mood: Optional[str] = None,
        category: Optional[str] = None,
        page: int = 1,
        page_size: int = 10,
    ) -> tuple[list[CommunityPost], int]:
        """Get community feed with filters"""
        query = select(CommunityPost).where(CommunityPost.is_approved == True)

        if post_type:
            query = query.where(CommunityPost.post_type == post_type)
        if mood:
            query = query.where(CommunityPost.mood == mood)
        if category:
            query = query.where(CommunityPost.category == category)

        # Eagerly load relationships
        query = query.options(
            selectinload(CommunityPost.reactions),
            selectinload(CommunityPost.comments),
        )

        # Get total count
        count_query = (
            select(func.count())
            .select_from(CommunityPost)
            .where(CommunityPost.is_approved == True)
        )
        if post_type:
            count_query = count_query.where(CommunityPost.post_type == post_type)
        if mood:
            count_query = count_query.where(CommunityPost.mood == mood)
        if category:
            count_query = count_query.where(CommunityPost.category == category)

        total_result = await self.db.execute(count_query)
        total_count = total_result.scalar()

        # Order by recent and add pagination
        query = (
            query.order_by(desc(CommunityPost.created_at))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )

        result = await self.db.execute(query)
        posts = result.scalars().all()

        return posts, total_count

    async def add_reaction(
        self,
        post_id: int,
        reaction_data: CommunityReactionCreate,
        user_id: Optional[int] = None,
    ):
        """Add or remove reaction to post - only one reaction per user per post"""
        logger.info(
            "Adding reaction to post_id: {post_id} by user_id: {user_id}, reaction_type: {reaction_type}, is_anonymous: {is_anonymous}",
            post_id=post_id,
            user_id=user_id,
            reaction_type=reaction_data.reaction_type,
            is_anonymous=reaction_data.is_anonymous,
        )

        # Check post exists
        post_result = await self.db.execute(
            select(CommunityPost).where(CommunityPost.id == post_id)
        )
        post = post_result.scalar()
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")

        # For authenticated users (is_anonymous=False), check by user_id
        # For anonymous users, allow multiple reactions of different types
        if user_id and not reaction_data.is_anonymous:
            existing_result = await self.db.execute(
                select(CommunityReaction).where(
                    and_(
                        CommunityReaction.post_id == post_id,
                        CommunityReaction.user_id == user_id,
                    )
                )
            )
        else:
            # For anonymous users, check if same reaction type already exists
            existing_result = await self.db.execute(
                select(CommunityReaction).where(
                    and_(
                        CommunityReaction.post_id == post_id,
                        CommunityReaction.reaction_type == reaction_data.reaction_type,
                        CommunityReaction.is_anonymous == True,
                    )
                )
            )

        existing = existing_result.scalar()

        if existing:
            # If same reaction type, remove it (toggle off)
            if existing.reaction_type == reaction_data.reaction_type:
                logger.info(
                    "Removing existing reaction from post_id: {post_id} by user_id: {user_id}",
                    post_id=post_id,
                    user_id=user_id,
                )
                await self.db.delete(existing)
                post.reaction_count = max(0, (post.reaction_count or 1) - 1)
                await self.db.commit()

                return {
                    "removed": True,
                    "reaction_type": reaction_data.reaction_type,
                    "post_id": post_id,
                }
            else:
                # Different reaction type - replace old one with new one
                logger.info(
                    "Replacing reaction on post_id: {post_id} from {old_type} to {new_type}",
                    post_id=post_id,
                    old_type=existing.reaction_type,
                    new_type=reaction_data.reaction_type,
                )
                existing.reaction_type = reaction_data.reaction_type
                await self.db.commit()
                await self.db.refresh(existing)

                return {
                    "id": existing.id,
                    "post_id": existing.post_id,
                    "reaction_type": existing.reaction_type,
                    "is_anonymous": existing.is_anonymous,
                    "user_id": existing.user_id,
                    "removed": False,
                    "replaced": True,
                }

        # Add new reaction
        reaction = CommunityReaction(
            post_id=post_id,
            user_id=user_id if not reaction_data.is_anonymous else None,
            reaction_type=reaction_data.reaction_type,
            is_anonymous=reaction_data.is_anonymous,
        )

        self.db.add(reaction)
        post.reaction_count = (post.reaction_count or 0) + 1

        await self.db.commit()
        await self.db.refresh(reaction)

        logger.info(
            "Created new reaction - user_id: {user_id}, is_anonymous: {is_anonymous}",
            user_id=reaction.user_id,
            is_anonymous=reaction.is_anonymous,
        )

        return {
            "id": reaction.id,
            "post_id": reaction.post_id,
            "reaction_type": reaction.reaction_type,
            "is_anonymous": reaction.is_anonymous,
            "user_id": reaction.user_id,
            "removed": False,
        }

    async def add_comment(
        self,
        post_id: int,
        comment_data: CommunityCommentCreate,
        user_id: Optional[int] = None,
    ) -> CommunityComment:
        """Add comment to post"""
        # Check post exists
        post_result = await self.db.execute(
            select(CommunityPost).where(CommunityPost.id == post_id)
        )
        post = post_result.scalar()
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")

        pseudonym = None
        if comment_data.is_anonymous:
            pseudonym = generate_pseudonym()

        comment = CommunityComment(
            post_id=post_id,
            user_id=user_id if not comment_data.is_anonymous else None,
            content=comment_data.content,
            is_anonymous=comment_data.is_anonymous,
            pseudonym=pseudonym,
            is_approved=True,
        )

        self.db.add(comment)

        # Update post comment count
        post.comment_count = (post.comment_count or 0) + 1

        await self.db.commit()
        await self.db.refresh(comment)

        logger.info(
            "Created new comment - user_id: {user_id}, is_anonymous: {is_anonymous}",
            user_id=comment.user_id,
            is_anonymous=comment.is_anonymous,
        )

        return comment

    async def get_active_challenges(self) -> list[CommunityChallenge]:
        """Get current active challenges"""
        now = datetime.utcnow()
        result = await self.db.execute(
            select(CommunityChallenge)
            .where(
                and_(
                    CommunityChallenge.start_date <= now,
                    CommunityChallenge.end_date >= now,
                )
            )
            .order_by(desc(CommunityChallenge.start_date))
        )
        return result.scalars().all()

    async def join_challenge(
        self,
        challenge_id: int,
        user_id: Optional[int] = None,
    ) -> ChallengeStat:
        """Join a challenge"""
        # Check challenge exists
        challenge_result = await self.db.execute(
            select(CommunityChallenge).where(CommunityChallenge.id == challenge_id)
        )
        challenge = challenge_result.scalar()
        if not challenge:
            raise HTTPException(status_code=404, detail="Challenge not found")

        # Check if already joined
        existing_result = await self.db.execute(
            select(ChallengeStat).where(
                and_(
                    ChallengeStat.challenge_id == challenge_id,
                    ChallengeStat.user_id == user_id,
                )
            )
        )
        existing = existing_result.scalar()
        if existing:
            return existing

        stat = ChallengeStat(
            challenge_id=challenge_id,
            user_id=user_id,
            entries=[],
        )

        self.db.add(stat)
        challenge.participant_count = (challenge.participant_count or 0) + 1

        await self.db.commit()
        await self.db.refresh(stat)
        return stat

    async def add_challenge_entry(
        self,
        challenge_id: int,
        day: int,
        content: str,
        user_id: Optional[int] = None,
    ) -> ChallengeStat:
        """Add entry to challenge"""
        stat_result = await self.db.execute(
            select(ChallengeStat).where(
                and_(
                    ChallengeStat.challenge_id == challenge_id,
                    ChallengeStat.user_id == user_id,
                )
            )
        )
        stat = stat_result.scalar()
        if not stat:
            raise HTTPException(status_code=404, detail="Not joined challenge")

        if stat.entries is None:
            stat.entries = []

        stat.entries.append(
            {
                "day": day,
                "content": content,
                "date": datetime.utcnow().isoformat(),
            }
        )
        stat.days_completed = len(stat.entries)

        await self.db.commit()
        await self.db.refresh(stat)
        return stat

    async def save_post(
        self,
        post_id: int,
        user_id: int,
    ) -> SavedPost:
        """Save a post for later"""
        # Check if post exists
        post_result = await self.db.execute(
            select(CommunityPost).where(CommunityPost.id == post_id)
        )
        post = post_result.scalar()
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")

        # Check if already saved
        existing_result = await self.db.execute(
            select(SavedPost).where(
                and_(
                    SavedPost.user_id == user_id,
                    SavedPost.post_id == post_id,
                )
            )
        )
        existing = existing_result.scalar()
        if existing:
            raise HTTPException(status_code=400, detail="Post already saved")

        saved_post = SavedPost(
            user_id=user_id,
            post_id=post_id,
        )

        self.db.add(saved_post)
        await self.db.commit()
        await self.db.refresh(saved_post)
        return saved_post

    async def unsave_post(
        self,
        post_id: int,
        user_id: int,
    ):
        """Remove saved post"""
        result = await self.db.execute(
            select(SavedPost).where(
                and_(
                    SavedPost.user_id == user_id,
                    SavedPost.post_id == post_id,
                )
            )
        )
        saved_post = result.scalar()
        if not saved_post:
            raise HTTPException(status_code=404, detail="Saved post not found")

        await self.db.delete(saved_post)
        await self.db.commit()

    async def get_saved_posts(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 10,
    ) -> tuple[list[SavedPost], int]:
        """Get user's saved posts"""
        # Get total count
        count_query = (
            select(func.count())
            .select_from(SavedPost)
            .where(SavedPost.user_id == user_id)
        )
        total_result = await self.db.execute(count_query)
        total_count = total_result.scalar()

        # Get saved posts with post details
        query = (
            select(SavedPost)
            .where(SavedPost.user_id == user_id)
            .options(
                selectinload(SavedPost.post).selectinload(CommunityPost.reactions),
                selectinload(SavedPost.post).selectinload(CommunityPost.comments),
            )
            .order_by(desc(SavedPost.saved_at))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )

        result = await self.db.execute(query)
        saved_posts = result.scalars().all()

        return saved_posts, total_count


# Routes
@router.post("/posts", status_code=201)
async def create_post(
    title: str = Form(None),
    content: str = Form(...),
    post_type: str = Form(...),
    mood: str = Form(None),
    is_anonymous: bool = Form(True),
    tags: str = Form("[]"),
    images: list[UploadFile] = File(default=[]),
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Create community post with optional images"""
    service = CommunityService(db)

    # Parse tags from JSON string
    import json

    try:
        tags_list = json.loads(tags) if tags else []
    except:
        tags_list = []

    # Handle image uploads
    image_urls = []
    for image in images[:4]:  # Max 4 images
        # Generate unique filename
        file_ext = os.path.splitext(image.filename)[1]
        unique_filename = f"{uuid4()}{file_ext}"
        file_path = UPLOAD_DIR / unique_filename

        # Save file
        with open(file_path, "wb") as buffer:
            content_bytes = await image.read()
            buffer.write(content_bytes)

        # Store relative URL - ensure path is correct
        image_urls.append(f"/uploads/community/{unique_filename}")
        logger.info(f"Uploaded image to: {file_path}")

    post_data = CommunityPostCreate(
        title=title,
        content=content,
        post_type=post_type,
        mood=mood,
        is_anonymous=is_anonymous,
        tags=tags_list,
        images=image_urls,
    )

    post = await service.create_post(post_data, user_id)
    return {
        "id": post.id,
        "post_type": post.post_type,
        "title": post.title,
        "content": post.content,
        "is_anonymous": post.is_anonymous,
        "pseudonym": post.pseudonym,
        "mood": post.mood,
        "tags": post.tags,
        "images": image_urls,
        "reaction_count": post.reaction_count or 0,
        "comment_count": post.comment_count or 0,
        "created_at": post.created_at,
    }


@router.get("/posts/feed", response_model=CommunityPostFeed)
async def get_feed(
    post_type: Optional[str] = Query(None),
    mood: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Get community feed"""
    service = CommunityService(db)
    posts, total_count = await service.get_feed(
        post_type=post_type,
        mood=mood,
        category=category,
        page=page,
        page_size=page_size,
    )

    # Fetch user data for non-anonymous posts and comments
    posts_response = []
    for post in posts:
        user_name = None
        # user_avatar = None

        # If post is not anonymous and has user_id, fetch user data
        if not post.is_anonymous and post.user_id:
            user_result = await db.execute(
                # select(User.name, User.profile_picture).where(User.id == post.user_id)
                select(User.name).where(User.id == post.user_id)
            )
            user_data = user_result.first()
            if user_data:
                user_name = user_data.name
                # user_avatar = user_data.profile_picture

        # Process comments to include user data
        comments_with_user_data = []
        for comment in post.comments:
            comment_user_name = None
            # comment_user_avatar = None

            if not comment.is_anonymous and comment.user_id:
                comment_user_result = await db.execute(
                    select(User.name).where(User.id == comment.user_id)
                )
                comment_user_data = comment_user_result.first()
                if comment_user_data:
                    comment_user_name = comment_user_data.name
                    # comment_user_avatar = comment_user_data.profile_picture

            comments_with_user_data.append(
                {
                    "id": comment.id,
                    "content": comment.content,
                    "is_anonymous": comment.is_anonymous,
                    "pseudonym": comment.pseudonym if comment.is_anonymous else None,
                    "user_name": comment_user_name,
                    # "user_avatar": comment_user_avatar,
                    "is_approved": comment.is_approved,
                    "created_at": comment.created_at,
                }
            )

        posts_response.append(
            {
                "id": post.id,
                "post_type": post.post_type,
                "title": post.title,
                "content": post.content,
                "is_anonymous": post.is_anonymous,
                "pseudonym": post.pseudonym,
                "user_name": user_name,
                # "user_avatar": user_avatar,
                "category": post.category,
                "mood": post.mood,
                "tags": post.tags,
                "images": post.images or [],
                "reaction_count": post.reaction_count or 0,
                "comment_count": post.comment_count or 0,
                "created_at": post.created_at,
                "reactions": post.reactions,
                "comments": comments_with_user_data,
            }
        )

    return CommunityPostFeed(
        posts=posts_response,
        total_count=total_count,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/posts/{post_id}/reactions",
    status_code=201,
)
async def add_reaction(
    post_id: int,
    reaction_data: CommunityReactionCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Add or remove reaction to post"""
    service = CommunityService(db)
    response = await service.add_reaction(post_id, reaction_data, user_id)
    return response


@router.post(
    "/posts/{post_id}/comments", response_model=CommunityCommentCreate, status_code=201
)
async def add_comment(
    post_id: int,
    comment_data: CommunityCommentCreate,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Add comment to post"""
    service = CommunityService(db)
    comment = await service.add_comment(post_id, comment_data, user_id)
    return comment


@router.get("/challenges", response_model=list[CommunityChallengeResponse])
async def get_active_challenges(
    db: AsyncSession = Depends(get_db),
):
    """Get active community challenges"""
    service = CommunityService(db)
    challenges = await service.get_active_challenges()
    return challenges


@router.post(
    "/challenges/{challenge_id}/join",
    response_model=ChallengeProgressResponse,
    status_code=201,
)
async def join_challenge(
    challenge_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Join a challenge"""
    service = CommunityService(db)
    stat = await service.join_challenge(challenge_id, user_id)
    return ChallengeProgressResponse(
        challenge_id=stat.challenge_id,
        days_completed=stat.days_completed,
        is_completed=stat.is_completed,
        joined_date=stat.joined_date,
    )


@router.post("/challenges/{challenge_id}/entry")
async def add_challenge_entry(
    challenge_id: int,
    day: int,
    content: str,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Add entry to challenge"""
    service = CommunityService(db)
    stat = await service.add_challenge_entry(challenge_id, day, content, user_id)
    return {
        "message": "Entry added successfully",
        "days_completed": stat.days_completed,
    }


@router.post("/posts/{post_id}/save", status_code=201)
async def save_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Save a post for later viewing"""
    if not user_id:
        raise HTTPException(
            status_code=401, detail="Authentication required to save posts"
        )

    service = CommunityService(db)
    saved_post = await service.save_post(post_id, user_id)

    return {
        "message": "Post saved successfully",
        "saved_at": saved_post.saved_at,
    }


@router.delete("/posts/{post_id}/save")
async def unsave_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Remove saved post"""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    service = CommunityService(db)
    await service.unsave_post(post_id, user_id)

    return {"message": "Post unsaved successfully"}


@router.get("/posts/saved")
async def get_saved_posts(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
):
    """Get user's saved posts"""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    service = CommunityService(db)
    saved_posts, total_count = await service.get_saved_posts(
        user_id=user_id,
        page=page,
        page_size=page_size,
    )

    # Format response with full post details
    posts_response = []
    for saved_post in saved_posts:
        post = saved_post.post

        # Fetch user data for non-anonymous posts
        user_name = None
        if not post.is_anonymous and post.user_id:
            user_result = await db.execute(
                select(User.name).where(User.id == post.user_id)
            )
            user_data = user_result.first()
            if user_data:
                user_name = user_data.name

        posts_response.append(
            {
                "id": saved_post.id,
                "saved_at": saved_post.saved_at,
                "post": {
                    "id": post.id,
                    "post_type": post.post_type,
                    "title": post.title,
                    "content": post.content,
                    "is_anonymous": post.is_anonymous,
                    "pseudonym": post.pseudonym,
                    "user_name": user_name,
                    "category": post.category,
                    "mood": post.mood,
                    "tags": post.tags,
                    "images": post.images or [],
                    "reaction_count": post.reaction_count or 0,
                    "comment_count": post.comment_count or 0,
                    "created_at": post.created_at,
                    "reactions": post.reactions,
                    "comments": post.comments,
                },
            }
        )

    return {
        "saved_posts": posts_response,
        "total_count": total_count,
        "page": page,
        "page_size": page_size,
    }
