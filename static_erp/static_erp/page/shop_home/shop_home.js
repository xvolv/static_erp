frappe.pages["shop-home"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Shop Home"), single_column: true });
	const tiles = [
		["🔍", __("Find Part"), () => frappe.set_route("parts-shop")],
		["🛒", __("New Sale"), () => frappe.set_route("parts-shop")],
		["💵", __("Take Payment"), () => frappe.set_route("take-payment")],
		["📋", __("Who Owes Me"), () => frappe.set_route("List", "Sales Invoice", { docstatus: 1, outstanding_amount: [">", 0] })],
	];
	if (frappe.user.has_role(["Shop Owner", "System Manager"])) tiles.push(["📈", __("My Business"), () => frappe.set_route("shop-owner")]);
	const $grid = $('<div class="shop-tiles"></div>').appendTo(page.main);
	tiles.forEach(([icon, label, go]) => {
		$('<button class="shop-tile"></button>').append($("<span>").text(icon), $("<b>").text(label)).on("click", go).appendTo($grid);
	});
};
