import frappe
from frappe.utils import flt, nowdate

ROLES = ["Shop Owner", "System Manager"]
LOW_STOCK = 3


@frappe.whitelist()
def summary():
	"""Totals for the owner's default company. Only owners may call this."""
	frappe.only_for(ROLES)
	company = frappe.defaults.get_user_default("Company") or frappe.db.get_single_value("Global Defaults", "default_company")
	today = nowdate()
	v = {"company": company, "today": today}
	sales = frappe.db.sql(
		"""select count(*) as n, ifnull(sum(base_net_total), 0) as total from `tabSales Invoice`
		where company = %(company)s and docstatus = 1 and posting_date = %(today)s""", v, as_dict=True)[0]
	# Profit = price without tax, minus what the parts cost
	profit = frappe.db.sql(
		"""select ifnull(sum(i.base_net_amount - i.incoming_rate * i.stock_qty), 0) from `tabSales Invoice Item` i
		join `tabSales Invoice` s on s.name = i.parent
		where s.company = %(company)s and s.docstatus = 1 and s.posting_date = %(today)s and s.update_stock = 1""", v)[0][0]
	received = frappe.db.sql(
		"""select ifnull(mode_of_payment, 'Other') as method, sum(base_received_amount) as total from `tabPayment Entry`
		where company = %(company)s and docstatus = 1 and payment_type = 'Receive' and posting_date = %(today)s
		group by method order by total desc""", v, as_dict=True)
	debts = frappe.db.sql(
		"""select customer, sum(outstanding_amount) as total from `tabSales Invoice`
		where company = %(company)s and docstatus = 1 and outstanding_amount > 0
		group by customer order by total desc limit 10""", v, as_dict=True)
	debt_total = frappe.db.sql(
		"""select ifnull(sum(outstanding_amount), 0) from `tabSales Invoice`
		where company = %(company)s and docstatus = 1 and outstanding_amount > 0""", v)[0][0]
	low = frappe.db.sql(
		"""select i.item_name, ifnull(sum(b.actual_qty), 0) as qty from `tabItem` i
		left join (`tabBin` b join `tabWarehouse` w on w.name = b.warehouse and w.company = %(company)s) on b.item_code = i.name
		where i.disabled = 0 and i.is_stock_item = 1 and i.has_variants = 0
		group by i.name, i.item_name having qty <= %(low)s order by qty, i.item_name limit 10""", {**v, "low": LOW_STOCK}, as_dict=True)
	return {
		"company": company, "currency": frappe.db.get_value("Company", company, "default_currency"),
		"count": sales.n, "sales": flt(sales.total), "profit": flt(profit), "received": received,
		"debts": debts, "debt_total": flt(debt_total), "low": low,
	}
