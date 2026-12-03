frappe.query_reports["Part Finder"] = {
	filters: [
		{ fieldname: "vehicle_model", label: __("Vehicle Model"), fieldtype: "Link", options: "Vehicle Model" },
		{ fieldname: "year", label: __("Year"), fieldtype: "Int" },
		{ fieldname: "part_number", label: __("Part Number"), fieldtype: "Data" },
	],
};
