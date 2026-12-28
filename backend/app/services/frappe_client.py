import os

import httpx
from dotenv import load_dotenv

load_dotenv()

FRAPPE_URL = os.getenv("FRAPPE_URL")
FRAPPE_API_KEY = os.getenv("FRAPPE_API_KEY")
FRAPPE_API_SECRET = os.getenv("FRAPPE_API_SECRET")


def get_frappe_headers():
    if not all([FRAPPE_URL, FRAPPE_API_KEY, FRAPPE_API_SECRET]):
        raise RuntimeError("Frappe configuration is incomplete")

    return {
        "Authorization": f"token {FRAPPE_API_KEY}:{FRAPPE_API_SECRET}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }


async def call_frappe_method(method: str, params=None, http_method="GET"):
    """Call a whitelisted CampusCare method in Frappe."""

    if not FRAPPE_URL:
        raise RuntimeError("FRAPPE_URL is not configured")

    url = (
        f"{FRAPPE_URL.rstrip('/')}"
        f"/api/method/campuscare.campuscare.api.ticket.{method}"
    )

    async with httpx.AsyncClient(timeout=30.0) as client:
        if http_method.upper() == "POST":
            response = await client.post(
                url,
                headers=get_frappe_headers(),
                json=params or {},
            )
        else:
            response = await client.get(
                url,
                headers=get_frappe_headers(),
                params=params or {},
            )

        response.raise_for_status()
        result = response.json()

        return result.get("message", result)


async def get_logged_in_user():
    url = f"{FRAPPE_URL.rstrip('/')}/api/method/frappe.auth.get_logged_user"

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            url,
            headers=get_frappe_headers()
        )
        response.raise_for_status()
        return response.json()


async def create_frappe_ticket(ticket_data: dict):
    """Legacy test helper; production creation uses the custom API."""
    url = (
        f"{FRAPPE_URL.rstrip('/')}"
        "/api/method/helpdesk.helpdesk.doctype.hd_ticket.api.new"
    )

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            url,
            headers=get_frappe_headers(),
            json={"doc": ticket_data}
        )
        response.raise_for_status()
        return response.json()
