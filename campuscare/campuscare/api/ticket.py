import re
import frappe
from frappe import _


@frappe.whitelist()
def create_ticket(
    subject=None,
    description=None,
    priority=None,
    ticket_type=None,
    requester_email=None,
    raised_by=None,
    contact=None,
    creation=None
):
    """Create a CampusCare ticket using the existing Helpdesk DocType."""

    if not isinstance(subject, str) or not subject.strip():
        frappe.throw(_("Subject must be a non-empty string"))

    subject = subject.strip()

    if description is not None and not isinstance(description, str):
        frappe.throw(_("Description must be a string"))

    if priority is not None and not isinstance(priority, str):
        frappe.throw(_("Priority must be a string"))

    if not isinstance(ticket_type, str) or not ticket_type.strip():
        frappe.throw(_("Category must be a non-empty string"))

    if not isinstance(requester_email, str):
        frappe.throw(_("Requester email is required"))

    requester_email = requester_email.strip()

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", requester_email):
        frappe.throw(_("Invalid requester email address"))

    priority = priority.strip() if priority else None
    ticket_type = ticket_type.strip()

    if not frappe.db.exists("HD Ticket Type", ticket_type):
        frappe.throw(_("Invalid ticket type"))

    if priority and not frappe.db.exists("HD Ticket Priority", priority):
        frappe.throw(_("Invalid priority"))

    ticket = frappe.new_doc("HD Ticket")
    ticket.subject = subject
    ticket.description = description
    ticket.raised_by = requester_email
    ticket.ticket_type = ticket_type

    if priority:
        ticket.priority = priority

    ticket.insert()

    return {
        "ticket_id": ticket.name,
        "subject": ticket.subject,
        "requester_email": ticket.raised_by,
        "ticket_type": ticket.ticket_type,
        "status": ticket.status,
        "status_category": ticket.status_category,
        "message": "Ticket created successfully",
    }



@frappe.whitelist()
def list_tickets(status=None, category=None, ticket_type=None, limit=20, start=0):
    """List tickets with optional filters and pagination."""

    filters = {}

    # Filter by status
    if status is not None:
        if not isinstance(status, str) or not status.strip():
            frappe.throw(_("Status must be a non-empty string"))

        status = status.strip()

        status_config = frappe.db.get_value(
            "HD Ticket Status",
            status,
            "enabled"
        )

        if not status_config:
            frappe.throw(_("Invalid or disabled ticket status"))

        filters["status"] = status

    # Filter by category (mapped to ticket_type)
    if category is not None:
        if not isinstance(category, str) or not category.strip():
            frappe.throw(_("Category must be a non-empty string"))

        category = category.strip()

        if not frappe.db.exists("HD Ticket Type", category):
            frappe.throw(_("Invalid ticket category"))

        filters["ticket_type"] = category

    # Backward compatibility for ticket_type parameter
    if ticket_type is not None:
        if not isinstance(ticket_type, str) or not ticket_type.strip():
            frappe.throw(_("Ticket type must be a non-empty string"))

        ticket_type = ticket_type.strip()

        if not frappe.db.exists("HD Ticket Type", ticket_type):
            frappe.throw(_("Invalid ticket type"))

        if category is not None and category != ticket_type:
            frappe.throw(_("Category and ticket type must match"))

        filters["ticket_type"] = ticket_type

    # Validate pagination
    try:
        limit = int(limit)
        start = int(start)
    except (TypeError, ValueError):
        frappe.throw(_("Limit and start must be valid integers"))

    limit = min(max(limit, 1), 100)
    start = max(start, 0)

    # Fetch newest tickets first
    tickets = frappe.get_list(
        "HD Ticket",
        filters=filters,
        fields=[
            "name",
            "subject",
            "status",
            "status_category",
            "priority",
            "ticket_type",
            "raised_by",
            "contact",
            "creation"
        ],
        order_by="creation desc",
        limit_start=start,
        limit_page_length=limit
    )

    # Get total matching count
    count_result = frappe.get_list(
        "HD Ticket",
        filters=filters,
        fields=["count(name) as total_count"],
        limit_page_length=1
    )

    total_count = count_result[0].total_count if count_result else 0

    return {
        "total_count": total_count,
        "count": len(tickets),
        "tickets": tickets
    }



@frappe.whitelist()
def get_ticket(ticket_id=None):
    """Fetch details of a single ticket."""

    if not isinstance(ticket_id, str) or not ticket_id.strip():
        frappe.throw(_("Ticket ID must be a non-empty string"))

    ticket_id = ticket_id.strip()

    accessible_tickets = frappe.get_list(
        "HD Ticket",
        filters={"name": ticket_id},
        fields=["name"],
        limit_page_length=1
    )

    if not accessible_tickets:
        frappe.throw(_("Ticket not found"))

    ticket = frappe.get_doc("HD Ticket", ticket_id)
    ticket.check_permission("read")

    return {
        "ticket_id": ticket.name,
        "subject": ticket.subject,
        "description": ticket.description,
        "status": ticket.status,
        "status_category": ticket.status_category,
        "priority": ticket.priority,
        "ticket_type": ticket.ticket_type,
        "resolution_details": ticket.resolution_details,
        "creation": ticket.creation,
        "modified": ticket.modified,
        "requester_email": ticket.raised_by,
        "requester": ticket.contact or ticket.raised_by,
    }


@frappe.whitelist()
def update_ticket_status(ticket_id=None, new_status=None, resolution_notes=None):
    """Update ticket status using the CampusCare workflow."""

    if not isinstance(ticket_id, str) or not ticket_id.strip():
        frappe.throw(_("Ticket ID must be a non-empty string"))

    if not isinstance(new_status, str) or not new_status.strip():
        frappe.throw(_("New status must be a non-empty string"))

    if resolution_notes is not None and not isinstance(resolution_notes, str):
        frappe.throw(_("Resolution notes must be a string"))

    ticket_id = ticket_id.strip()
    new_status = new_status.strip()

    frappe.has_permission("HD Ticket", "write", doc=ticket_id, throw=True)
    ticket = frappe.get_doc("HD Ticket", ticket_id)
    previous_status = ticket.status
    allowed_transitions = {
        "Open": ["In Progress"],
        "In Progress": ["Resolved"],
        "Resolved": []
    }

    if new_status not in allowed_transitions.get(ticket.status, []):
        frappe.throw(
            _("Invalid transition from {0} to {1}").format(
                ticket.status, new_status
            )
        )

    status_config = frappe.db.get_value(
        "HD Ticket Status",
        new_status,
        ["category", "enabled"],
        as_dict=True
    )

    if not status_config or not status_config.enabled:
        frappe.throw(_("Invalid or disabled ticket status"))

    if new_status == "Resolved":
        if not resolution_notes or not resolution_notes.strip():
            frappe.throw(_("Resolution notes are required"))

        ticket.resolution_details = resolution_notes.strip()

    ticket.status = new_status
    ticket.status_category = status_config.category


    ticket.save()

    # Record every status change in the Frappe timeline
    history_message = (
        f"Ticket status changed from {previous_status} to {new_status}."
    )

    if new_status == "Resolved":
        history_message += (
            " Resolution notes: " + resolution_notes.strip()
        )

    ticket.add_comment("Info", history_message)


    return {
        "ticket_id": ticket.name,
        "previous_status": previous_status,
        "current_status": ticket.status,
        "status_category": ticket.status_category,
        "resolution_details": ticket.resolution_details,
        "message": "Ticket status updated successfully"
    }

@frappe.whitelist()
def get_ticket_history(ticket_id=None):
    """Fetch status history for a single ticket."""

    if not isinstance(ticket_id, str) or not ticket_id.strip():
        frappe.throw(_("Ticket ID must be a non-empty string"))

    ticket_id = ticket_id.strip()

    # Check ticket visibility and existence
    accessible_tickets = frappe.get_list(
        "HD Ticket",
        filters={"name": ticket_id},
        fields=["name"],
        limit_page_length=1
    )

    if not accessible_tickets:
        frappe.throw(_("Ticket not found"))

    # Retrieve timeline comments for this ticket
    history = frappe.get_all(
        "Comment",
        filters={
            "reference_doctype": "HD Ticket",
            "reference_name": ticket_id,
            "comment_type": "Info"
        },
        fields=[
            "name",
            "content",
            "creation",
            "owner"
        ],
        order_by="creation asc"
    )

    return {
        "ticket_id": ticket_id,
        "count": len(history),
        "history": history
    }
