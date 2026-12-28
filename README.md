# CampusCare — Helpdesk Management System

CampusCare is a campus helpdesk application that allows students to submit support requests and administrators to manage and resolve tickets.

## Architecture

- Frontend: React, Vite, React Router
- Backend: Python, FastAPI, httpx
- Helpdesk platform: Frappe Framework and Frappe Helpdesk
- Integration: Frappe REST API
- Authentication: HMAC-SHA256 signed bearer tokens

## Features

### Student Portal
- Submit support tickets.
- Enter subject, description, email, category, and priority.
- Receive submission feedback.
- Validate required fields and email format.

### Administrator Dashboard
- Secure administrator login.
- View and filter tickets.
- View ticket details and history.
- Navigate ticket lists using pagination.
- Update ticket status.
- Require resolution notes before resolving tickets.

### Ticket Workflow

1. Open
2. In Progress
3. Resolved

## Project Structure

- `backend/` — FastAPI backend and Frappe integration.
- `campuscare/` — Custom Frappe application APIs.
- `frontend/` — React frontend.
- `AI_USAGE.md` — AI assistance disclosure.

## Prerequisites

- Python 3.12.3 (verified)
- Node.js and npm compatible with the installed Vite version
- Frappe Bench
- Frappe Helpdesk installed on your Frappe site
- CampusCare custom Frappe app installed on that site


## Frappe Setup

CampusCare requires an existing Frappe site with Frappe Helpdesk installed.

1. Set up Frappe Bench and create a site.
2. Install Frappe Helpdesk.
3. Place CampusCare inside the Bench apps directory.
4. Install it using `bench --site your-site-name install-app campuscare`.
5. Configure ticket types, priorities, and statuses.
6. Generate API credentials for an authorized Frappe user.

Start Frappe using `bench start` from the Bench directory.

## Backend Setup

From the repository root:

1. Open the backend directory: `cd backend`.
2. Create a virtual environment: `python3 -m venv .venv`.
3. Activate it: `source .venv/bin/activate`.
4. Install dependencies: `pip install -r requirements.txt`.
5. Copy configuration: `cp .env.example .env`.

Configure `FRAPPE_URL`, `FRAPPE_API_KEY`, `FRAPPE_API_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_TOKEN_SECRET` in `backend/.env`. Never commit this file or expose credentials.

Start the API from the backend directory:

`uvicorn app.main:app --host 127.0.0.1 --port 8002 --reload`

API documentation: `http://127.0.0.1:8002/docs`

## Frontend Setup

Open another terminal from the repository root:

1. Enter the frontend directory: `cd frontend`.
2. Install dependencies: `npm ci`.
3. Create `.env.local` with `VITE_API_BASE_URL=http://127.0.0.1:8002`.
4. Start the development server: `npm run dev`.
5. Open the local URL printed by Vite, usually `http://localhost:5173`.

Ensure the FastAPI backend and Frappe services are running.

## Validation

Run these commands from the relevant directories:

- Frontend lint: `npm run lint`
- Frontend production build: `npm run build`
- Backend syntax check: `python -m compileall app`

## Security Notes

- Never commit `.env` or `.env.local` files.
- Do not expose Frappe API credentials or administrator passwords.
- Keep Frappe API secrets on the backend; never put them in frontend configuration.
- Use fictional student information in demonstrations and screenshots.

## Sample Data

Fictional ticket examples are provided in `sample-data/demo-tickets.json`. The ticket types and priorities must match the options configured in your Frappe Helpdesk instance.

## Demo Workflow

1. Open the student portal.
2. Submit a support request using fictional information.
3. Log in to the administrator dashboard.
4. Find and open the submitted ticket.
5. Inspect its details and history.
6. Change its status from Open to In Progress.
7. Resolve it with resolution notes.
8. Verify the updated status and history.
9. Demonstrate filtering and pagination.

## AI Assistance Disclosure

See [AI_USAGE.md](AI_USAGE.md) for the AI assistance disclosure and developer verification details.

## License

This project is provided under the MIT License. See [license.txt](license.txt).

## Verified Environment

| Component | Version |
|---|---|
| Python | 3.12.3 |
| Frappe | 15.132.1 |
| Frappe Helpdesk | 15.3.1 |
| CampusCare | 0.0.1 |

Frappe commit: `bbf0eab21ae92782fca79434a4aea45627759115`

Helpdesk commit: `4d85375e4ef6835b54c064d2e5ecef2ab6aa644b`

Both use the `version-15` branch.

## Loading Sample Tickets

Start the FastAPI backend on port 8002. From the repository root, run:

`python3 scripts/load_sample_tickets.py`

The script submits fictional tickets through the CampusCare API.
The default API URL is `http://127.0.0.1:8002`.
Set `CAMPUSCARE_API_URL` to override it.

Run the loader only once per demo site unless duplicate tickets are intended.

## Manual Verification Checklist

- [ ] Submit a ticket with valid details.
- [ ] Confirm it is created in Frappe with Open status.
- [ ] Log in to the administrator dashboard.
- [ ] Filter tickets by status and category.
- [ ] Open a ticket and inspect its details and history.
- [ ] Attempt Open directly to Resolved and confirm rejection.
- [ ] Attempt resolution without a note and confirm rejection.
- [ ] Change Open to In Progress.
- [ ] Resolve with a non-empty resolution note.
- [ ] Refresh and verify the final status and history.
- [ ] Confirm React sends ticket requests through FastAPI, not directly to Frappe.

## Status and History Consistency

Status updates and their corresponding history comments are written
within the same Frappe API request. Verify both after a successful update.
A forced history-write failure has not been independently tested.
