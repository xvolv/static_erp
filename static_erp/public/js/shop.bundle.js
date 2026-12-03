frappe.provide("static_erp");

static_erp.is_seller = () => frappe.user.has_role("Shop Seller") && !frappe.user.has_role("System Manager");

static_erp.home_button = (page) => page.add_inner_button(__("Home"), () => frappe.set_route("shop-home"));

static_erp.methods = async (company) => {
	const all = (await frappe.call("static_erp.shop.payment_methods")).message || {};
	return all[company] || Object.values(all)[0] || [];
};

// Ask how the customer paid, then record the payment
static_erp.pay = (invoice, method, done) => {
	const d = new frappe.ui.Dialog({
		title: __("Payment by {0}", [method.name]),
		fields: method.needs_reference
			? [{ fieldname: "reference", label: __("Reference number"), fieldtype: "Data", reqd: 1 }]
			: [{ fieldtype: "HTML", options: `<p>${__("Did you receive the full amount?")}</p>` }],
		primary_action_label: __("Yes, paid"),
		primary_action: (v) => {
			d.disable_primary_action();
			frappe
				.call({ method: "static_erp.shop.take_payment", type: "POST", freeze: true, args: { invoice, method: method.name, reference: v.reference || "" } })
				.then(() => {
					d.hide();
					frappe.show_alert({ message: __("Paid"), indicator: "green" });
					done();
				})
				.catch(() => d.enable_primary_action());
		},
	});
	d.show();
};

// Send shop sellers to their simple home page
$(document).on("app_ready", () => {
	const path = window.location.pathname.replace(/\/$/, "");
	if (static_erp.is_seller() && ["/desk", "/app"].includes(path)) frappe.set_route("shop-home");
});
