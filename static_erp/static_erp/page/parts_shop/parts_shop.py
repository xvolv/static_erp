import frappe

from static_erp.static_erp.report.part_finder.part_finder import execute


@frappe.whitelist()
def search(vehicle_model=None, year=None, text=None):
	frappe.has_permission("Item", "read", throw=True)
	names = None
	if vehicle_model:
		names = {r.item for r in execute({"vehicle_model": vehicle_model, "year": year})[1]}
	if text:
		found = {r.item for r in execute({"part_number": text})[1]}
		found |= set(frappe.get_list("Item", {"item_name": ["like", f"%{text}%"], "disabled": 0}, pluck="name"))
		names = found if names is None else names & found
	filters = {"disabled": 0, "is_sales_item": 1, "has_variants": 0}
	if names is not None:
		filters["name"] = ["in", list(names) or [""]]
	items = frappe.get_list("Item", filters, ["name", "item_name", "image"], order_by="item_name", limit=60)
	codes = [i.name for i in items] or [""]
	price_list = frappe.db.get_single_value("Selling Settings", "selling_price_list") or "Standard Selling"
	prices = frappe.get_all(
		"Item Price", {"item_code": ["in", codes], "price_list": price_list}, ["item_code", "price_list_rate", "currency"]
	)
	stock = frappe.get_all(
		"Bin", {"item_code": ["in", codes], "actual_qty": [">", 0]}, ["item_code", "warehouse", "actual_qty"], order_by="warehouse"
	)
	for i in items:
		price = next((p for p in prices if p.item_code == i.name), None)
		i.price = price and price.price_list_rate
		i.currency = price and price.currency
		i.stock = [{"warehouse": s.warehouse, "qty": s.actual_qty} for s in stock if s.item_code == i.name]
	return items
