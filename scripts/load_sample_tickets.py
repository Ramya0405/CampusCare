import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
SAMPLE_FILE = ROOT / "sample-data" / "demo-tickets.json"
API_BASE_URL = os.getenv("CAMPUSCARE_API_URL", "http://127.0.0.1:8002")


def main():
    if not SAMPLE_FILE.exists():
        print(f"Sample file not found: {SAMPLE_FILE}")
        return 1

    with SAMPLE_FILE.open(encoding="utf-8") as file:
        tickets = json.load(file)

    if not isinstance(tickets, list) or not tickets:
        print("Sample data must contain a non-empty JSON array.")
        return 1

    endpoint = f"{API_BASE_URL.rstrip('/')}/tickets"

    for index, ticket in enumerate(tickets, start=1):
        payload = {
            "subject": ticket["subject"],
            "description": ticket.get("description", ""),
            "requester_email": ticket["requester_email"],
            "category": ticket["ticket_type"],
            "priority": ticket.get("priority"),
        }

        request = Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urlopen(request, timeout=30) as response:
                result = json.loads(response.read().decode("utf-8"))

            print(
                f"[{index}/{len(tickets)}] Created: "
                f"{result.get('ticket_id', 'ID unavailable')} - "
                f"{result.get('subject', ticket.get('subject'))}"
            )

        except HTTPError as error:
            details = error.read().decode("utf-8", errors="replace")
            print(f"Ticket {index} failed: HTTP {error.code}: {details}")
            return 1

        except (URLError, TimeoutError) as error:
            print(f"Could not connect to CampusCare API: {error}")
            return 1

    print(f"\nSuccessfully loaded {len(tickets)} sample tickets.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
