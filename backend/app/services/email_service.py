"""Lightweight email transport for transactional auth emails.

Transport priority:
  1. Resend API  — HTTPS/443, no firewall issues.  Set RESEND_API_KEY in .env.
  2. SMTP        — port 587 (STARTTLS) or 465 (SSL).  Fallback when Resend not configured.
  3. Dev log     — prints the code when neither is configured (local dev only).

Language support: callers pass ``lang='en'`` or ``lang='vi'``.
The backend reads the ``Accept-Language`` request header (set by the
mobile app) and forwards it here. Both subject and body are localised.
"""

from __future__ import annotations

import smtplib
from email.message import EmailMessage

import httpx
from loguru import logger

from app.core.config import settings

_RESEND_URL = "https://api.resend.com/emails"


def _resend_configured() -> bool:
    return bool(settings.RESEND_API_KEY)


def _smtp_configured() -> bool:
    return bool(settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD)


async def _send_via_resend(
    to: str, subject: str, body_plain: str, body_html: str | None = None
) -> None:
    """Send via Resend API over HTTPS — works even when SMTP ports are blocked."""
    payload: dict = {
        "from": settings.SMTP_FROM,
        "to": [to],
        "subject": subject,
        "text": body_plain,
    }
    if body_html:
        payload["html"] = body_html

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            _RESEND_URL,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            json=payload,
        )
    if resp.status_code not in (200, 201):
        raise RuntimeError(
            f"Resend API error {resp.status_code}: {resp.text}"
        )


def _send_via_smtp(to: str, subject: str, body_plain: str, body_html: str | None = None) -> None:
    msg = EmailMessage()
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body_plain)
    if body_html:
        msg.add_alternative(body_html, subtype="html")

    if settings.SMTP_USE_SSL:
        # Implicit SSL (port 465) — wraps the connection in TLS from the start.
        with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as s:
            s.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            s.send_message(msg)
    else:
        # STARTTLS (port 587, default) — upgrades plain connection to TLS.
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as s:
            if settings.SMTP_USE_TLS:
                s.starttls()
            s.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            s.send_message(msg)


async def _dispatch(
    to: str, subject: str, body_plain: str, body_html: str | None, label: str
) -> None:
    """Route to Resend → SMTP → dev-log, in that priority order."""
    if _resend_configured():
        await _send_via_resend(to, subject, body_plain, body_html)
        logger.info(f"[email_service] {label} sent via Resend to {to}")
        return

    if _smtp_configured():
        _send_via_smtp(to, subject, body_plain, body_html)
        logger.info(f"[email_service] {label} sent via SMTP to {to}")
        return

    # Dev / CI fallback — no credentials configured.
    logger.info(f"[email_service] (dev) {label} for {to}: code is in the OTP fields")


_CARD_STYLE = (
    "font-family:Georgia,serif;max-width:480px;margin:auto;padding:32px 24px;"
    "background:#F5F0FF;border-radius:16px;color:#2D2540;"
)
_CODE_STYLE = (
    "font-size:36px;font-weight:700;letter-spacing:10px;text-align:center;"
    "padding:20px 0;color:#8479C8;background:#fff;border-radius:12px;margin:0 0 20px;"
)


def _html_card(greeting: str, intro: str, code: str, expire_note: str, ignore_note: str) -> str:
    return f"""
<div style="{_CARD_STYLE}">
  <h2 style="font-size:22px;margin-bottom:8px;color:#8479C8;">HealinhLinh ✨</h2>
  <p style="margin:0 0 20px;">{greeting}</p>
  <p style="margin:0 0 12px;">{intro}</p>
  <div style="{_CODE_STYLE}">{code}</div>
  <p style="font-size:13px;color:#7A7090;margin:0 0 8px;">{expire_note}</p>
  <p style="font-size:13px;color:#7A7090;margin:0;">{ignore_note}</p>
  <hr style="margin:28px 0;border:none;border-top:1px solid #E0D8F5;"/>
  <p style="font-size:12px;color:#A094C0;text-align:center;">HealinhLinh · healinglinh.life</p>
</div>"""


def _otp_content(code: str, name: str | None, lang: str) -> tuple[str, str, str]:
    """Return (subject, plain_body, html_body) for the OTP email."""
    if lang == "en":
        greeting = f"Hello {name}," if name else "Hello,"
        subject = f"HealinhLinh — Verification code: {code}"
        plain = (
            f"{greeting}\n\n"
            f"Your HealinhLinh verification code is: {code}\n\n"
            "This code expires in 10 minutes. If you did not request it, "
            "you can safely ignore this email.\n\n"
            "— HealinhLinh"
        )
        html = _html_card(
            greeting,
            "Your email verification code:",
            code,
            "This code expires in <strong>10 minutes</strong>.",
            "If you did not request this, please ignore this email.",
        )
    else:
        greeting = f"Xin chào {name}," if name else "Xin chào,"
        subject = f"HealinhLinh — Mã xác minh: {code}"
        plain = (
            f"{greeting}\n\n"
            f"Mã xác minh HealinhLinh của bạn là: {code}\n\n"
            "Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu mã này, "
            "vui lòng bỏ qua email này.\n\n"
            "— HealinhLinh"
        )
        html = _html_card(
            greeting,
            "Mã xác minh email của bạn:",
            code,
            "Mã có hiệu lực trong <strong>10 phút</strong>.",
            "Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.",
        )
    return subject, plain, html


def _reset_content(code: str, name: str | None, lang: str) -> tuple[str, str, str]:
    """Return (subject, plain_body, html_body) for the password-reset email."""
    if lang == "en":
        greeting = f"Hello {name}," if name else "Hello,"
        subject = f"HealinhLinh — Password reset code: {code}"
        plain = (
            f"{greeting}\n\n"
            f"Your HealinhLinh password reset code: {code}\n\n"
            "This code expires in 10 minutes. If you did not request a password "
            "reset, please ignore this email.\n\n"
            "— HealinhLinh"
        )
        html = _html_card(
            greeting,
            "Password reset code:",
            code,
            "This code expires in <strong>10 minutes</strong>.",
            "If you did not request a password reset, please ignore this email.",
        )
    else:
        greeting = f"Xin chào {name}," if name else "Xin chào,"
        subject = f"HealinhLinh — Đặt lại mật khẩu: {code}"
        plain = (
            f"{greeting}\n\n"
            f"Mã đặt lại mật khẩu HealinhLinh của bạn: {code}\n\n"
            "Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, "
            "vui lòng bỏ qua email này.\n\n"
            "— HealinhLinh"
        )
        html = _html_card(
            greeting,
            "Mã đặt lại mật khẩu của bạn:",
            code,
            "Mã có hiệu lực trong <strong>10 phút</strong>.",
            "Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.",
        )
    return subject, plain, html


async def send_otp_email(
    to: str, code: str, name: str | None = None, lang: str = "vi"
) -> None:
    """Send the 6-digit verification code to a newly registered user."""
    subject, plain, html = _otp_content(code, name, lang)
    try:
        await _dispatch(to, subject, plain, html, "OTP email")
    except Exception as exc:
        logger.error(f"[email_service] Failed to send OTP email to {to}: {exc}")
        raise


async def send_password_reset_email(
    to: str, code: str, name: str | None = None, lang: str = "vi"
) -> None:
    subject, plain, html = _reset_content(code, name, lang)
    try:
        await _dispatch(to, subject, plain, html, "password reset email")
    except Exception as exc:
        logger.error(f"[email_service] Failed to send reset email to {to}: {exc}")
        raise
    except Exception as exc:
        logger.error(f"[email_service] Failed to send reset email to {to}: {exc}")
        raise
