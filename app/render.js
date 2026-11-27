// Rendering and filtering for Black Friday Scout.
// One job: turn DEALS into cards, and keep the visible list in sync with the
// search box, the category / store / discount filters, the sort order and the
// URL hash (so a filtered view is shareable and screenshottable).

import { DEALS, META, CATEGORIES, STORES, SIGNALS } from "./deals.js";

export const SIGNAL_ORDER = { "new-low": 0, strong: 1, routine: 2, watch: 3 };

// Distinct tile colours per brand, so cards are scannable without images.
const TILE_COLORS = {
  Apple: "#334155",
  Nintendo: "#c62828",
  Sony: "#1d4ed8",
  Bose: "#111827",
  Beats: "#b91c1c",
  HP: "#0f766e",
  LG: "#7c2d12",
  Samsung: "#1e40af",
  TCL: "#9a3412",
  Amazon: "#b45309",
  Dyson: "#6d28d9",
  Shark: "#0e7490",
  iRobot: "#15803d",
  Keurig: "#92400e",
  Ninja: "#be185d",
  Tineco: "#4d7c0f",
  LEGO: "#ca8a04",
  PlayStation: "#4338ca",
};

export function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

// Deal text is our own, but escape it on the way into HTML anyway: a stray
// "&" in a category name ("Home & Kitchen") must not break the markup.
export function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function discountPct(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function saving(deal) {
  return deal.usual - deal.sale;
}

export function initials(brand) {
  return brand
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function signalBadge(deal) {
  const sig = SIGNALS[deal.signal];
  return `<span class="sig sig-${deal.signal}" title="${sig.blurb}">${sig.label}</span>`;
}

export function cardHtml(deal) {
  const pct = discountPct(deal);
  const color = TILE_COLORS[deal.brand] || "#475569";
  return `
  <article class="card" data-deal="${deal.id}" tabindex="0" role="button" aria-label="${deal.name}, ${money(deal.sale)} at ${deal.store}">
    <div class="card-top">
      <span class="tile" style="--tile:${color}" aria-hidden="true">${initials(deal.brand)}</span>
      <span class="store-badge">${deal.store}</span>
    </div>
    <h3>${esc(deal.name)}</h3>
    <p class="brand">${esc(deal.brand)} &middot; ${esc(deal.category)}</p>
    <p class="prices">
      <span class="sale">${money(deal.sale)}</span>
      <span class="usual">${money(deal.usual)}</span>
      <span class="pct">&minus;${pct}%</span>
    </p>
    <p class="save-line">You save ${money(saving(deal))}</p>
    ${signalBadge(deal)}
    <p class="evidence">${esc(deal.evidence)}</p>
    <div class="card-foot">
      <a class="view-btn" href="${deal.link}" target="_blank" rel="noopener">View at ${deal.store} &nearr;</a>
      <p class="checked">Price checked ${META.checkedDate} &middot; ${deal.source}</p>
    </div>
  </article>`;
}

export function sortDeals(list, sort) {
  const copy = [...list];
  switch (sort) {
    case "saving":
      return copy.sort((a, b) => saving(b) - saving(a));
    case "price-low":
      return copy.sort((a, b) => a.sale - b.sale);
    case "price-high":
      return copy.sort((a, b) => b.sale - a.sale);
    case "signal":
      return copy.sort(
        (a, b) => SIGNAL_ORDER[a.signal] - SIGNAL_ORDER[b.signal] || discountPct(b) - discountPct(a),
      );
    case "discount":
    default:
      return copy.sort((a, b) => discountPct(b) - discountPct(a) || saving(b) - saving(a));
  }
}

export function filterDeals(state) {
  const q = state.q.trim().toLowerCase();
  return DEALS.filter((deal) => {
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All" && deal.store !== state.store) return false;
    if (discountPct(deal) < state.min) return false;
    if (state.lowsOnly && deal.signal !== "new-low") return false;
    if (q && !(deal.name + " " + deal.brand + " " + deal.category).toLowerCase().includes(q)) return false;
    return true;
  });
}

export function renderGrid(gridEl, list) {
  gridEl.innerHTML = list.map(cardHtml).join("");
}

export function renderCompare(listEl) {
  // Group identical products sold at two stores and show the cheaper one.
  const byName = new Map();
  for (const deal of DEALS) {
    if (!byName.has(deal.name)) byName.set(deal.name, []);
    byName.get(deal.name).push(deal);
  }
  const rows = [];
  for (const [name, group] of byName) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => a.sale - b.sale);
    const best = sorted[0];
    const other = sorted[1];
    const gap = other.sale - best.sale;
    rows.push(`<li><span class="cmp-name">${name}</span><span>${best.store} ${money(best.sale)} vs ${other.store} ${money(other.sale)} &mdash; <span class="cmp-verdict">${gap === 0 ? "a tie" : best.store + " wins by " + money(gap)}</span></span></li>`);
  }
  listEl.innerHTML = rows.join("");
}

export function statsHtml() {
  const lows = DEALS.filter((d) => d.signal === "new-low").length;
  const best = DEALS.reduce((a, b) => (saving(b) > saving(a) ? b : a), DEALS[0]);
  return {
    deals: String(DEALS.length),
    lows: String(lows),
    best: money(saving(best)),
    stores: String(STORES.length),
  };
}

export function readHash() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return {
    q: params.get("q") || "",
    category: params.get("cat") || "All",
    store: params.get("store") || "All",
    min: Number(params.get("min") || 0),
    sort: params.get("sort") || "discount",
    lowsOnly: params.get("lows") === "1",
    deal: params.get("deal") || "",
  };
}

export function writeHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category !== "All") params.set("cat", state.category);
  if (state.store !== "All") params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort !== "discount") params.set("sort", state.sort);
  if (state.lowsOnly) params.set("lows", "1");
  if (state.deal) params.set("deal", state.deal);
  const hash = params.toString();
  history.replaceState(null, "", hash ? "#" + hash : window.location.pathname);
}
