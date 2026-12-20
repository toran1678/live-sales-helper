import asyncio

import httpx

from app.core.config import Settings
from app.main import app


def test_health_check() -> None:
    async def _run() -> httpx.Response:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(
            transport=transport, base_url="http://test"
        ) as client:
            return await client.get("/health")

    response = asyncio.run(_run())
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "service" in body


def test_admin_emails_env_parsing() -> None:
    settings = Settings(admin_emails="Admin@Example.com, staff@example.com ")
    assert settings.is_admin_email("admin@example.com") is True
    assert settings.is_admin_email("staff@example.com") is True
    assert settings.is_admin_email("guest@example.com") is False
