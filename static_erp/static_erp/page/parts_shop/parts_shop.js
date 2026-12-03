frappe.pages["parts-shop"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Parts Shop"), single_column: true });
	const esc = (v) => frappe.utils.escape_html(String(v == null ? "" : v));
	const add = (f) => page.add_field({ ...f, change: () => load() });
	const vehicle = add({ fieldname: "vehicle_model", label: __("Vehicle Model"), fieldtype: "Link", options: "Vehicle Model" });
	const year = add({ fieldname: "year", label: __("Year"), fieldtype: "Int" });
	const text = add({ fieldname: "text", label: __("Part name or number"), fieldtype: "Data" });
	const $grid = $('<div class="parts-grid"></div>').appendTo(page.main);
	let last = 0;

	function card(i) {
		const stock = i.stock.length
			? i.stock.map((s) => `<span class="part-badge">${esc(s.warehouse.replace(/ - [^-]+$/, ""))}: <b>${esc(s.qty)}</b></span>`).join("")
			: `<span class="part-badge part-out">${__("Out of stock")}</span>`;
		const price = i.price ? `${esc(i.currency)} ${Number(i.price).toLocaleString()}` : __("No price");
		return `<a class="part-card" href="/desk/item/${encodeURIComponent(i.name)}">
			<img src="${esc(i.image || "/assets/static_erp/images/part.svg")}" alt="">
			<div class="part-body"><div class="part-name">${esc(i.item_name)}</div>
			<div class="text-muted">${esc(i.name)}</div><div class="part-price">${price}</div>${stock}</div></a>`;
	}

	function load() {
		const call = ++last;
		frappe.call({
			method: "static_erp.static_erp.page.parts_shop.parts_shop.search",
			args: { vehicle_model: vehicle.get_value(), year: year.get_value(), text: text.get_value() },
			callback: (r) => {
				if (call !== last) return;
				const items = r.message || [];
				$grid.html(items.length ? items.map(card).join("") : `<p class="text-muted">${__("No matching parts")}</p>`);
			},
		});
	}
	load();
};
