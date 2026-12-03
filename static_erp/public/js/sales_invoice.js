frappe.ui.form.on("Sales Invoice", {
	async refresh(frm) {
		const seller = frappe.user.has_role("Shop Seller");
		if (!seller) return;
		if (static_erp.is_seller()) {
			const hide = () => frm.remove_custom_button(__("Payment"), __("Create"));
			hide();
			setTimeout(hide, 600);
		}
		if (frm.doc.docstatus !== 1 || frm.doc.is_return || !(frm.doc.outstanding_amount > 0)) return;
		const name = frm.doc.name;
		const methods = await static_erp.methods(frm.doc.company);
		if (frm.doc.name !== name) return;
		methods.forEach((m) =>
			frm.add_custom_button(m.name, () => static_erp.pay(name, m, () => frm.reload_doc()), __("Take Payment"))
		);
	},
});
