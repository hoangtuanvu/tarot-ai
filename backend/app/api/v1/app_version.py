"""Public endpoint that lets the mobile app check whether it needs to update.

This endpoint requires **no authentication** so it is reachable even when:
  - the user's JWT has expired, or
  - the user is on the login screen before authenticating.

Version comparison logic lives entirely on the mobile client; this endpoint
is a thin configuration source backed by env vars.

/ Endpoint công khai để app mobile kiểm tra phiên bản — không cần xác thực.
Mọi logic so sánh phiên bản nằm phía client; endpoint này chỉ cung cấp
cấu hình lấy từ biến môi trường.
"""

from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


@router.get("")
async def get_app_version():
    """Return the current version gate configuration.

    Fields
    ------
    latest_version
        The most recent published version.  Clients running an older version
        will be shown a *soft* (dismissable) update prompt.
        / Phiên bản mới nhất đã phát hành.  App cũ hơn sẽ thấy gợi ý
        cập nhật nhẹ (có thể bỏ qua).

    minimum_version
        The oldest version the backend still fully supports.  Clients running
        an older version will be shown a *force* (non-dismissable) update
        modal and cannot continue until they update.
        / Phiên bản cũ nhất mà backend vẫn hỗ trợ đầy đủ.  App cũ hơn sẽ
        thấy màn hình bắt buộc cập nhật — không thể dùng app cho đến khi cập nhật.

    force_update
        Convenience boolean: ``true`` when ``minimum_version > latest_version``
        is NOT the case and a hard gate should be enforced at that version.
        Clients should derive this themselves by comparing their running version
        against ``minimum_version``.
        / Boolean tiện lợi.  Client nên tự so sánh với ``minimum_version``.

    store_url_ios / store_url_android
        Deep links to the respective app stores.  Empty string means the
        platform is not published yet.
        / Link vào App Store / Google Play.  Chuỗi rỗng nghĩa là chưa phát hành
        trên nền tảng đó.
    """
    return {
        "latest_version":   settings.RELEASED_VERSION,
        "minimum_version":  settings.APP_MINIMUM_VERSION,
        "store_url_ios":    settings.APP_STORE_URL_IOS,
        "store_url_android": settings.APP_STORE_URL_ANDROID,
    }
