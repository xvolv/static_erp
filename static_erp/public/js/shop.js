// Send shop sellers to their simple home page
$(document).on("app_ready", () => {
	const seller = frappe.user.has_role("Shop Seller") && !frappe.user.has_role("System Manager");
	const path = window.location.pathname.replace(/\/$/, "");
	if (seller && ["/desk", "/app"].includes(path)) frappe.set_route("shop-home");
});
