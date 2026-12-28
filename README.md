# CampusCare – Helpdesk Management System

CampusCare is a campus helpdesk application that allows students to submit support tickets and administrators to manage and resolve them.

## Architecture

- Frontend: React, Vite, React Router
- Backend: Python, FastAPI, Pydantic, httpx
- Helpdesk platform: Frappe Framework
- Integration: Frappe REST API
- Authentication: HMAC-SHA256 signed bearer tokens

## Features

### Student Portal
- Submit support tickets.
- Provide subject, description, email, category, and priority.
- Receive submission feedback.

### Admin Dashboard
- Secure administrator login.
- View and filter tickets.
- View ticket details and history.
- Update ticket status.
- Require resolution notes when resolving tickets.

### Ticket Workflow
- Open
- In Progress
- Resolved

## Project Structure

- `backend/` – FastAPI backend and Frappe integration.
- `campuscare/` – Custom Frappe application APIs.
- `frontend/` – React frontend.
- `AI_USAGE.md` – AI assistance disclosure.

## Prerequisites

- Python 3.11+
- Node.js and npm
- Frappe Bench with CampusCare installed.

## Backend Configuration

Create `backend/.env` using `backend/.env.example`.

Configure:

- `FRAPPE_URL`
- `FRAPPE_API_KEY`
- `FRAPPE_API_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN_SECRET`

Never commit `.env` or expose credentials.

## Run Backend

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
