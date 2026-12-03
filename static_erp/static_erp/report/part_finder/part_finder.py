import frappe
from frappe import _


def execute(filters=None):
	f = frappe._dict(filters or {})
	columns = [
		{"fieldname": "item", "label": _("Part"), "fieldtype": "Link", "options": "Item", "width": 160},
		{"fieldname": "item_name", "label": _("Name"), "fieldtype": "Data", "width": 220},
		{"fieldname": "warehouse", "label": _("Branch / Warehouse"), "fieldtype": "Link", "options": "Warehouse", "width": 200},
		{"fieldname": "qty", "label": _("In Stock"), "fieldtype": "Float", "width": 100},
	]
	if not (f.vehicle_model or f.part_number):
		return columns, []
	where, values = ["i.disabled = 0"], {}
	if f.vehicle_model:
		where.append("""exists (select 1 from `tabPart Fitment` pf where pf.parent = i.name
			and pf.parenttype = 'Item' and pf.vehicle_model = %(vehicle_model)s
			and (%(year)s = 0 or ((ifnull(pf.year_from, 0) = 0 or pf.year_from <= %(year)s)
			and (ifnull(pf.year_to, 0) = 0 or pf.year_to >= %(year)s))))""")
		values.update(vehicle_model=f.vehicle_model, year=frappe.utils.cint(f.year))
	if f.part_number:
		where.append("""(i.name like %(number)s or exists (select 1 from `tabPart Cross Number` pc
			where pc.parent = i.name and pc.parenttype = 'Item' and pc.part_number like %(number)s))""")
		values["number"] = f"%{f.part_number.strip()}%"
	data = frappe.db.sql(
		f"""select i.name as item, i.item_name, b.warehouse, ifnull(b.actual_qty, 0) as qty
		from `tabItem` i left join `tabBin` b on b.item_code = i.name and b.actual_qty != 0
		where {" and ".join(where)} order by i.name, b.warehouse""",
		values,
		as_dict=True,
	)
	return columns, data
