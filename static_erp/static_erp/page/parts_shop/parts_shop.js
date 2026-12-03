frappe.pages["parts-shop"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Parts Shop"), single_column: true });
	const esc = (v) => frappe.utils.escape_html(String(v == null ? "" : v));
	const add = (f) => page.add_field({ ...f, change: () => load() });
	const vehicle = add({ fieldname: "vehicle_model", label: __("Vehicle Model"), fieldtype: "Link", options: "Vehicle Model" });
	const year = add({ fieldname: "year", label: __("Year"), fieldtype: "Int" });
	const text = add({ fieldname: "text", label: __("Part name or number"), fieldtype: "Data" });
	const $grid = $('<div class="parts-grid"></div>').appendTo(page.main);
	static_erp.home_button(page);
	let last = 0;
	let items = [];

	function card(i) {
		const stock = i.stock.length
			? i.stock.map((s) => `<span class="part-badge">${esc(s.warehouse.replace(/ - [^-]+$/, ""))}: <b>${esc(s.qty)}</b></span>`).join("")
			: `<span class="part-badge part-out">${__("Out of stock")}</span>`;
		const price = i.price ? `${esc(i.currency)} ${Number(i.price).toLocaleString()}` : __("No price");
		return `<a class="part-card" href="/desk/item/${encodeURIComponent(i.name)}">
			<img src="${esc(i.image || "/assets/static_erp/images/part.svg")}" alt="">
			<div class="part-body"><div class="part-name">${esc(i.item_name)}</div>
			<div class="text-muted">${esc(i.name)}</div><div class="part-price">${price}</div>${stock}${i.stock.length && i.price ? `<button class="btn btn-primary btn-sm btn-block part-sell" data-item="${esc(i.name)}">${__("Sell")}</button>` : ""}</div></a>`;
	}

	function load() {
		const call = ++last;
		frappe.call({
			method: "static_erp.static_erp.page.parts_shop.parts_shop.search",
			args: { vehicle_model: vehicle.get_value(), year: year.get_value(), text: text.get_value() },
			callback: (r) => {
				if (call !== last) return;
				items = r.message || [];
				$grid.html(items.length ? items.map(card).join("") : `<p class="text-muted">${__("No matching parts")}</p>`);
			},
		});
	}
	async function sell(i) {
		const methods = await static_erp.methods(frappe.defaults.get_default("company"));
		const chosen = () => methods.find((m) => m.name === d.get_value("method"));
		const ref = () => {
			const need = chosen()?.needs_reference ? 1 : 0;
			d.set_df_property("reference", "hidden", need ? 0 : 1);
			d.set_df_property("reference", "reqd", need);
		};
		const d = new frappe.ui.Dialog({
			title: __("Sell {0}", [esc(i.item_name)]),
			fields: [
				{ fieldname: "pic", fieldtype: "HTML", options: `<img class="sell-pic" src="${esc(i.image || "/assets/static_erp/images/part.svg")}">` },
				{ fieldname: "warehouse", label: __("Branch"), fieldtype: "Select", reqd: 1, options: i.stock.map((s) => ({ value: s.warehouse, label: `${s.warehouse.replace(/ - [^-]+$/, "")} (${s.qty})` })), default: i.stock[0].warehouse },
				{ fieldname: "qty", label: __("Quantity"), fieldtype: "Int", reqd: 1, default: 1, change: () => total() },
				{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer", reqd: 1 },
				{ fieldname: "method", label: __("Payment"), fieldtype: "Select", reqd: 1, options: [...methods.map((m) => m.name), __("Pay later")], default: methods.length ? methods[0].name : __("Pay later"), change: () => ref() },
				{ fieldname: "reference", label: __("Reference number"), fieldtype: "Data", hidden: 1 },
				{ fieldname: "total", fieldtype: "HTML" },
			],
			primary_action_label: __("Sell"),
			primary_action: (v) => {
				d.disable_primary_action();
				frappe.call({ method: "static_erp.shop.sell", type: "POST", freeze: true, args: { item: i.name, warehouse: v.warehouse, qty: v.qty, customer: v.customer, method: chosen()?.name || "", reference: chosen()?.needs_reference ? v.reference : "" } })
					.then((r) => {
						d.hide();
						frappe.show_alert({ message: __("Sold: {0}", [r.message.invoice]), indicator: "green" });
						load();
					})
					.catch(() => d.enable_primary_action());
			},
		});
		const total = () => d.get_field("total").$wrapper.html(`<h3>${__("Total")}: ${esc(i.currency)} ${(Number(i.price) * (d.get_value("qty") || 0)).toLocaleString()}</h3>`);
		d.show();
		total();
		ref();
	}
	$grid.on("click", ".part-sell", function (e) {
		e.preventDefault();
		e.stopPropagation();
		const i = items.find((x) => x.name === $(this).attr("data-item"));
		if (i) sell(i);
	});
	load();
};
