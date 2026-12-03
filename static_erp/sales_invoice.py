import frappe
from frappe import _


def check_phone(doc, method=None):
	"""Stop a Sales Invoice from saving without a delivery phone number."""
	if not (doc.get("custom_delivery_phone") or "").strip():
		frappe.throw(_("Please enter a delivery phone number"))
