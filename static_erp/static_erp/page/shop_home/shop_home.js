frappe.pages["shop-home"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Shop Home"), single_column: true });
	const tiles = [
		["🔍", __("Find Part"), () => frappe.set_route("parts-shop")],
		["🛒", __("New Sale"), () => frappe.new_doc("Sales Invoice", { update_stock: 1 })],
		["💵", __("Payments"), () => frappe.set_route("List", "Payment Entry")],
		["📋", __("Who Owes Me"), () => frappe.set_route("List", "Sales Invoice", { docstatus: 1, outstanding_amount: [">", 0] })],
	];
	const $grid = $('<div class="shop-tiles"></div>').appendTo(page.main);
	tiles.forEach(([icon, label, go]) => {
		$('<button class="shop-tile"></button>').append($("<span>").text(icon), $("<b>").text(label)).on("click", go).appendTo($grid);
	});
};
