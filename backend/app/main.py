import httpx
import os
import hmac
from app.auth import create_token
from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.auth import require_admin
from app.services.frappe_client import (
    call_frappe_method,
    get_logged_in_user,
)

app = FastAPI(
    title="CampusCare API",
    description="Campus Helpdesk Management System",
    version="1.0.0",
)

# Allow the React/Vite development server to call FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TicketCreate(BaseModel):
    subject: str = Field(min_length=1, max_length=140)
    description: str = ""
    requester_email: str = Field(min_length=1)
    category: str = Field(min_length=1)
    priority: str | None = None


class TicketStatusUpdate(BaseModel):
    new_status: str = Field(min_length=1)
    resolution_notes: str | None = None

class AdminLogin(BaseModel):
    username: str
    password: str
def handle_frappe_error(error: httpx.HTTPStatusError):
    """Translate Frappe HTTP errors into safe API responses."""

    status_code = error.response.status_code

    if status_code == 417:
        raise HTTPException(
            status_code=400,
            detail="Frappe rejected the request. Check the supplied ticket data or workflow transition.",
        )

    if status_code in (403, 404):
        raise HTTPException(
            status_code=status_code,
            detail="The requested ticket or operation is unavailable.",
        )

    raise HTTPException(
        status_code=502,
        detail=f"Frappe service returned HTTP {status_code}.",
    )


@app.get("/")
def home():
    return {
        "message": "Welcome to CampusCare API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CampusCare Backend",
    }


@app.get("/frappe/test")
async def test_frappe_connection():
    try:
        result = await get_logged_in_user()
        return {
            "connection": "successful",
            "frappe_user": result.get("message"),
        }
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not authenticate with Frappe. Check backend configuration.",
        )


@app.get("/tickets")
async def list_tickets(
    status: str | None = None,
    category: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    start: int = Query(default=0, ge=0),
    admin: str = Depends(require_admin),
):
    params = {
        "status": status,
        "category": category,
        "limit": limit,
        "start": start,
    }
    params = {key: value for key, value in params.items() if value is not None}

    try:
        return await call_frappe_method("list_tickets", params)
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve tickets from Frappe.",
        )


@app.post("/tickets")
async def create_ticket(ticket: TicketCreate):
    params = {
        "subject": ticket.subject,
        "description": ticket.description,
        "requester_email": ticket.requester_email,
        "ticket_type": ticket.category,
        "priority": ticket.priority,
    }
    params = {key: value for key, value in params.items() if value is not None}

    try:
        return await call_frappe_method(
            "create_ticket",
            params,
            http_method="POST",
        )
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not create the ticket in Frappe.",
        )


@app.get("/tickets/{ticket_id}")
async def get_ticket(ticket_id: str, admin: str = Depends(require_admin)):
    try:
        return await call_frappe_method(
            "get_ticket",
            {"ticket_id": ticket_id},
        )
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve ticket details from Frappe.",
        )


@app.patch("/tickets/{ticket_id}/status")
async def update_ticket_status(
    ticket_id: str,
    update: TicketStatusUpdate,
    admin: str = Depends(require_admin),
):
    params = {
        "ticket_id": ticket_id,
        "new_status": update.new_status,
        "resolution_notes": update.resolution_notes,
    }
    params = {key: value for key, value in params.items() if value is not None}

    try:
        return await call_frappe_method(
            "update_ticket_status",
            params,
            http_method="POST",
        )
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not update ticket status in Frappe.",
        )


@app.get("/tickets/{ticket_id}/history")
async def get_ticket_history(ticket_id: str, admin: str = Depends(require_admin)):
    try:
        return await call_frappe_method(
            "get_ticket_history",
            {"ticket_id": ticket_id},
        )
    except httpx.HTTPStatusError as error:
        handle_frappe_error(error)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve ticket history from Frappe.",
        )
@app.post("/auth/login")
def admin_login(credentials: AdminLogin):
    username = os.getenv("ADMIN_USERNAME")
    password = os.getenv("ADMIN_PASSWORD")

    if not username or not password:
        raise HTTPException(
            status_code=503,
            detail="Admin authentication is not configured.",
        )

    if not (
        hmac.compare_digest(credentials.username, username)
        and hmac.compare_digest(credentials.password, password)
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password.",
        )

    return {
        "access_token": create_token(username),
        "token_type": "bearer",
        "expires_in": 3600,
    }
