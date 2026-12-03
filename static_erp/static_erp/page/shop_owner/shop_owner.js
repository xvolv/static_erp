frappe.pages["shop-owner"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("My Business"), single_column: true });
	static_erp.home_button(page);
	const esc = (v) => frappe.utils.escape_html(String(v == null ? "" : v));
	const $main = $('<div class="owner"></div>').appendTo(page.main);
	const rows = (list, empty, f) => (list.length ? list.map((x) => `<div class="owner-row">${f(x)}</div>`).join("") : `<p class="text-muted">${empty}</p>`);
	async function load() {
		const d = (await frappe.call("static_erp.owner.summary")).message;
		const money = (n) => `${esc(d.currency)} ${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
		const tile = (label, value) => `<div class="owner-tile"><div class="text-muted">${label}</div><b>${value}</b></div>`;
		const box = (title, body) => `<div class="owner-box"><h4>${title}</h4>${body}</div>`;
		const line = (a, b) => `<span>${esc(a)}</span><b>${b}</b>`;
		$main.html(
			`<div class="owner-grid">${tile(__("Sales today"), money(d.sales))}${tile(__("Number of sales"), esc(d.count))}${tile(__("Profit today"), money(d.profit))}${tile(__("Customers owe"), money(d.debt_total))}</div>
			<div class="owner-grid">${box(__("Money received today"), rows(d.received, __("None yet"), (x) => line(x.method, money(x.total))))}
			${box(__("Who owes money"), rows(d.debts, __("Nobody"), (x) => line(x.customer, money(x.total))))}
			${box(__("Low stock"), rows(d.low, __("None"), (x) => line(x.item_name, esc(x.qty))))}</div>`
		);
	}
	wrapper.load_summary = load;
};
frappe.pages["shop-owner"].on_page_show = (wrapper) => wrapper.load_summary();
