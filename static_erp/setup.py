import frappe
from frappe.permissions import add_permission, update_permission_property

ROLE = "Shop Seller"
READ = ["Item", "Item Price", "Price List", "Item Group", "UOM", "Warehouse", "Company", "Currency", "Mode of Payment", "Vehicle Model", "Bin", "Customer Group", "Territory"]
SELECT = ["Account", "Cost Center"]  # can be chosen in a form, but not opened
WORK = {
	"Customer": ["write", "create"],
	"Sales Invoice": ["write", "create", "submit", "print"],
	"Payment Entry": ["write", "create", "submit", "print"],
}


def setup_shop_role():
	"""Create the Shop Seller role and its permissions. Safe to run many times."""
	for role in (ROLE, "Shop Owner"):
		if not frappe.db.exists("Role", role):
			frappe.get_doc({"doctype": "Role", "role_name": role, "desk_access": 1}).insert(ignore_permissions=True)
	for dt in [*READ, *WORK]:
		if not frappe.db.exists("Custom DocPerm", {"parent": dt, "role": ROLE, "permlevel": 0}):
			add_permission(dt, ROLE, 0)
		for ptype in WORK.get(dt, []):
			update_permission_property(dt, ROLE, 0, ptype, 1)
	for dt in SELECT:
		if not frappe.db.exists("Custom DocPerm", {"parent": dt, "role": ROLE, "permlevel": 0}):
			add_permission(dt, ROLE, 0)
		update_permission_property(dt, ROLE, 0, "select", 1)
		for ptype in ("read", "write", "create", "delete", "export", "report", "print", "email", "share"):
			update_permission_property(dt, ROLE, 0, ptype, 0)
