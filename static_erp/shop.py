import frappe
from frappe import _
from frappe.utils import flt, nowdate

ROLES = ["Shop Seller", "System Manager"]


@frappe.whitelist(methods=["POST"])
def sell(item, warehouse, qty, customer, method=None, reference=None):
	"""Make a Sales Invoice for one part. ERPNext sets the price, never the browser."""
	frappe.only_for(ROLES)
	qty = flt(qty)
	if qty <= 0:
		frappe.throw(_("Quantity must be more than 0"))
	wh = frappe.db.get_value("Warehouse", {"name": warehouse, "is_group": 0, "disabled": 0}, ["name", "company"], as_dict=True)
	if not wh:
		frappe.throw(_("Choose a branch"))
	have = flt(frappe.db.get_value("Bin", {"item_code": item, "warehouse": warehouse}, "actual_qty"))
	if qty > have:
		frappe.throw(_("Only {0} in stock at this branch").format(have))
	invoice = frappe.get_doc(
		{
			"doctype": "Sales Invoice",
			"company": wh.company,
			"customer": customer,
			"update_stock": 1,
			"set_warehouse": warehouse,
			"items": [{"item_code": item, "qty": qty, "warehouse": warehouse}],
		}
	)
	invoice.insert()
	if flt(invoice.grand_total) <= 0:
		frappe.throw(_("This part has no price"))
	invoice.submit()
	if method:
		_receive(invoice.name, method, reference)
	return {"invoice": invoice.name, "total": invoice.rounded_total or invoice.grand_total, "paid": bool(method)}


@frappe.whitelist()
def unpaid():
	frappe.only_for(ROLES)
	return frappe.get_list(
		"Sales Invoice",
		{"docstatus": 1, "is_return": 0, "outstanding_amount": [">", 0]},
		["name", "company", "customer", "posting_date", "outstanding_amount", "currency"],
		order_by="posting_date",
		limit=100,
	)


@frappe.whitelist(methods=["POST"])
def take_payment(invoice, method, reference=None):
	frappe.only_for(ROLES)
	return _receive(invoice, method, reference)


def _methods(company):
	"""Payment methods the owner has linked to an account for this company."""
	rows = frappe.get_all(
		"Mode of Payment Account",
		{"company": company, "parenttype": "Mode of Payment", "default_account": ["is", "set"]},
		["parent", "default_account"],
	)
	out = {}
	for r in rows:
		if frappe.db.get_value("Mode of Payment", r.parent, "enabled"):
			out[r.parent] = r.default_account
	if "Cash" not in out and frappe.db.get_value("Mode of Payment", "Cash", "enabled"):
		cash = frappe.db.get_value("Company", company, "default_cash_account")
		if cash:
			out["Cash"] = cash
	return out


def _needs_reference(account):
	return frappe.db.get_value("Account", account, "account_type") == "Bank"


@frappe.whitelist()
def payment_methods():
	"""Method names only. Sellers never receive account names."""
	frappe.only_for(ROLES)
	result = {}
	for company in frappe.get_list("Company", pluck="name"):
		names = sorted(_methods(company).items(), key=lambda m: (m[0] != "Cash", m[0]))
		result[company] = [{"name": n, "needs_reference": _needs_reference(a)} for n, a in names]
	return result


def _receive(invoice, method, reference=None):
	"""Record full payment. The account is chosen here so sellers never see accounts."""
	inv = frappe.get_doc("Sales Invoice", invoice, for_update=True)
	inv.check_permission("read")
	frappe.has_permission("Payment Entry", "submit", throw=True)
	if inv.docstatus != 1 or inv.is_return or flt(inv.outstanding_amount) <= 0:
		frappe.throw(_("This sale is already paid or can't be paid"))
	currency = frappe.db.get_value("Company", inv.company, "default_currency")
	if inv.currency != currency:
		frappe.throw(_("Only {0} sales can be paid here").format(currency))
	account = _methods(inv.company).get(method)
	if not account:
		frappe.throw(_("This payment method isn't set up"))
	reference = (reference or "").strip()
	if _needs_reference(account):
		if not reference:
			frappe.throw(_("Enter the payment reference number"))
		if frappe.db.exists("Payment Entry", {"reference_no": reference, "mode_of_payment": method, "docstatus": 1}):
			frappe.throw(_("This reference number was already used"))
	amount = flt(inv.outstanding_amount)
	pay = frappe.get_doc(
		{
			"doctype": "Payment Entry",
			"payment_type": "Receive",
			"company": inv.company,
			"posting_date": nowdate(),
			"mode_of_payment": method,
			"party_type": "Customer",
			"party": inv.customer,
			"paid_from": inv.debit_to,
			"paid_to": account,
			"paid_from_account_currency": currency,
			"paid_to_account_currency": currency,
			"paid_amount": amount,
			"received_amount": amount,
			"source_exchange_rate": 1,
			"target_exchange_rate": 1,
			"reference_no": reference or None,
			"reference_date": nowdate() if reference else None,
			"references": [
				{"reference_doctype": "Sales Invoice", "reference_name": inv.name, "allocated_amount": amount}
			],
		}
	)
	pay.insert()
	pay.submit()
	return {"payment": pay.name, "amount": amount}
