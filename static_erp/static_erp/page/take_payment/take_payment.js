frappe.pages["take-payment"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Take Payment"), single_column: true });
	static_erp.home_button(page);
	const esc = (v) => frappe.utils.escape_html(String(v == null ? "" : v));
	const $list = $('<div class="pay-list"></div>').appendTo(page.main);
	let all = {};
	async function load() {
		all = (await frappe.call("static_erp.shop.payment_methods")).message || {};
		const rows = (await frappe.call("static_erp.shop.unpaid")).message || [];
		const buttons = (i) =>
			(all[i.company] || []).map((m) => `<button class="btn btn-primary pay-now" data-name="${esc(i.name)}" data-company="${esc(i.company)}" data-method="${esc(m.name)}">${esc(m.name)}</button>`).join(" ");
		$list.html(
			rows.length
				? rows.map((i) => `<div class="pay-row"><div><b>${esc(i.customer)}</b><div class="text-muted">${esc(i.name)} · ${esc(i.posting_date)}</div></div><div class="pay-amount">${esc(i.currency)} ${Number(i.outstanding_amount).toLocaleString()}</div><div>${buttons(i)}</div></div>`).join("")
				: `<p class="text-muted">${__("Nobody owes you money")}</p>`
		);
	}
	$list.on("click", ".pay-now", function () {
		const b = $(this);
		const m = (all[b.attr("data-company")] || []).find((x) => x.name === b.attr("data-method"));
		if (m) static_erp.pay(b.attr("data-name"), m, load);
	});
	wrapper.load_unpaid = load;
};
frappe.pages["take-payment"].on_page_show = (wrapper) => wrapper.load_unpaid();
