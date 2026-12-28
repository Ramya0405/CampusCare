# AI Usage Disclosure

AI tools were used as development assistants. All generated suggestions
were reviewed, adapted where necessary, and verified by the developer.

## 1. Programming Task — Sample Ticket Loader

**Representative prompt:**
"Create a Python script that loads fictional tickets from a JSON file
through the CampusCare FastAPI endpoint."

**AI assistance:**
AI helped draft the loader and its HTTP request logic.

**Developer decision:**
The initial payload used `ticket_type`. Code inspection showed that
the FastAPI `POST /tickets` endpoint expects `category` and maps it
to Frappe's `ticket_type`. I changed the loader to use `category`.
I retained the API-based approach rather than writing directly to
the Frappe database.

**Verification:**
- Python syntax compilation passed.
- The loader created two sample tickets through the API.
- Both tickets were verified in Frappe with the expected categories,
  priorities, and Open status.

**Relevant files:**
`scripts/load_sample_tickets.py`,
`sample-data/demo-tickets.json`,
`backend/app/main.py`.

## 2. Non-Programming Task — Documentation and Verification Planning

**Representative prompt:**
"Help organize the README so another developer can reproduce the
environment and manually verify the required ticket workflow."

**AI assistance:**
AI helped structure the environment details, setup notes,
sample-data instructions, and manual verification checklist.

**Developer decision:**
I included the exact versions and commits verified in my local
environment. I also documented that a forced history-write failure
was not independently tested instead of claiming that scenario
had been verified.

**Verification:**
- Compared documented versions with `bench version` and Git commits.
- Checked README commands against the actual backend port and loader.
- Ran `git diff --check` to check documentation formatting.

**Relevant files:**
`README.md`, `AI_USAGE.md`.

## Developer Responsibility

The developer reviewed and tested the application, made final
implementation decisions, and is responsible for the submitted code,
configuration, documentation, and verification results.
