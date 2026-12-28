# AI Usage Disclosure

AI tools were used as development assistants during the CampusCare project.
The developer made the final implementation decisions, reviewed suggested
changes, integrated the components, and performed manual testing.

## Examples of AI Assistance

### 1. Backend Authentication and API Protection

AI assistance was used to discuss administrator authentication and the
protection of ticket-management endpoints. This included reviewing the
HMAC-SHA256 signed bearer-token approach and troubleshooting authentication
integration between the React frontend and FastAPI backend.

Developer verification:
- Tested successful administrator login.
- Tested protected endpoints with valid authentication.
- Tested unauthorized access and invalid credentials.
- Verified that the frontend sends the authentication token for protected
  requests.

### 2. Frontend and Backend Integration Debugging

AI assistance was used to troubleshoot frontend API connection failures,
including API base URL configuration, backend startup, and CORS-related
issues during development.

Developer verification:
- Tested the backend health endpoint using curl.
- Verified frontend and backend connectivity.
- Tested student ticket submission from the frontend.
- Tested administrator login and ticket management using a fresh clone.

## Other Areas of Assistance

- Discussing React, FastAPI, and Frappe architecture.
- Reviewing API implementation and validation.
- Troubleshooting integration errors.
- Improving code readability and documentation.

## Developer Responsibility

The developer reviewed and modified suggested implementations, configured
the development environment, integrated the application, and performed
manual and API-level testing.

AI-generated suggestions were not treated as a substitute for testing.
The developer is responsible for the submitted code, its correctness,
security, maintenance, and final submission.
