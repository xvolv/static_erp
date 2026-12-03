import frappe
from frappe import _


def check_years(doc, method=None):
	for row in doc.get("custom_fitments") or []:
		if row.year_from and row.year_to and row.year_from > row.year_to:
			frappe.throw(_("Row {0}: From Year can't be after To Year").format(row.idx))
