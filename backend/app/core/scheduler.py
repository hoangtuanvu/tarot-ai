"""
APScheduler configuration for background jobs.
- morning_notifications: runs every hour to send morning push notifications at configured times
- evening_reminders: 14:00 UTC daily = 21:00 Vietnam time
- weekly_insights: Sunday 13:00 UTC = 20:00 Vietnam time
"""
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from loguru import logger

from app.db.models import async_session
from app.services.notification_sender import (
    send_morning_notifications,
    send_evening_reminders,
    send_weekly_insights_notification,
)


async def _run_morning_notifications() -> None:
    """Job: send morning push notifications."""
    logger.info("Scheduler: running morning notifications")
    async with async_session() as db:
        await send_morning_notifications(db)


async def _run_evening_reminders() -> None:
    """Job: send evening reminder push notifications."""
    logger.info("Scheduler: running evening reminders")
    async with async_session() as db:
        await send_evening_reminders(db)


async def _run_weekly_insights() -> None:
    """Job: send weekly insights push notifications."""
    logger.info("Scheduler: running weekly insights notification")
    async with async_session() as db:
        await send_weekly_insights_notification(db)


def create_scheduler() -> AsyncIOScheduler:
    """Create and configure the APScheduler instance."""
    scheduler = AsyncIOScheduler()

    # Morning notifications: run every minute so any configured time (00–59) is
    # matched exactly. send_morning_notifications() checks hour AND minute before
    # sending; the DB-level morning_notified_date guard prevents duplicates.
    # misfire_grace_time=1 → skips replays after server restart (DB guard is primary).
    # / Chạy mỗi phút để hỗ trợ đặt giờ bất kỳ (vd "06:37"). Hàm gửi kiểm tra cả
    # giờ lẫn phút; cột morning_notified_date ngăn gửi trùng. misfire_grace_time=1
    # bỏ qua replay sau khi server restart.
    scheduler.add_job(
        _run_morning_notifications,
        trigger=CronTrigger(minute="*"),  # every minute — exact-time matching
        id="morning_notifications",
        replace_existing=True,
        misfire_grace_time=1,  # 1 s → any restart replay is skipped; DB guard is the safety net
    )

    # Evening reminders: 14:00 UTC = 21:00 Vietnam time
    scheduler.add_job(
        _run_evening_reminders,
        trigger=CronTrigger(hour=14, minute=0),
        id="evening_reminders",
        replace_existing=True,
        misfire_grace_time=300,
    )

    # Weekly insights: Sunday 13:00 UTC = 20:00 Vietnam time
    scheduler.add_job(
        _run_weekly_insights,
        trigger=CronTrigger(day_of_week="sun", hour=13, minute=0),
        id="weekly_insights",
        replace_existing=True,
        misfire_grace_time=600,
    )

    return scheduler
