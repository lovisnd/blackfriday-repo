// Boot for Black Friday Scout.
// Wires the search box, filter chips, sort control and the deal-detail
// dialog to the render helpers, and keeps the URL hash in sync so a
// filtered view can be shared or screenshotted.

import { DEALS, META, CATEGORIES, STORES, SIGNALS } from "./deals.js";
import {
  money,
  discountPct,
  saving,
  filterDeals,
  sortDeals,
  renderGrid,
  renderCompare,
  statsHtml,
  readHash,
  writeHash,
} from "./render.js";

const $ = (id) => document.getElementById(id);

const state = readHash();
if (!CATEGORIES.includes(state.category)) state.category = "All";
if (!STORES.includes(state.store)) state.store = "All";
if (![0, 25, 40, 50].includes(state.min)) state.min = 0;

const grid = $("deal-grid");
const resultsLine = $("results-line");
const emptyMsg = $("empty");
const searchInput = $("search");
const sortSelect = $("sort");
const lowsOnly = $("lows-only");
const detail = $("detail");
const detailCard = $("detail-card");

function buildChips(container, values, current, onPick) {
  container.innerHTML = "";
  for (const value of ["All", ...values]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = value;
    btn.setAttribute("aria-pressed", String(value === current));
    btn.addEventListener("click", () => onPick(value));
    container.appendChild(btn);
  }
}

function buildDiscountChips() {
  for (const btn of document.querySelectorAll("#discount-chips .chip")) {
    const min = Number(btn.dataset.min);
    btn.setAttribute("aria-pressed", String(min === state.min));
    btn.onclick = () => {
      state.min = min;
      refresh();
    };
  }
}

function applyStateToControls() {
  searchInput.value = state.q;
  sortSelect.value = state.sort;
  lowsOnly.checked = state.lowsOnly;
  buildChips($("category-chips"), CATEGORIES, state.category, (v) => {
    state.category = v;
    refresh();
  });
  buildChips($("store-chips"), STORES, state.store, (v) => {
    state.store = v;
    refresh();
  });
  buildDiscountChips();
}

function refresh() {
  const filtered = filterDeals(state);
  const sorted = sortDeals(filtered, state.sort);
  renderGrid(grid, sorted);
  emptyMsg.hidden = sorted.length > 0;
  const best = sorted.length
    ? sorted.reduce((a, b) => (discountPct(b) > discountPct(a) ? b : a), sorted[0])
    : null;
  resultsLine.innerHTML = sorted.length
    ? `<strong>${sorted.length} of ${DEALS.length} deals</strong> shown` +
      (state.category !== "All" ? ` &middot; ${state.category}` : "") +
      (state.store !== "All" ? ` &middot; ${state.store}` : "") +
      (state.min ? ` &middot; ${state.min}% off or more` : "") +
      (state.lowsOnly ? " &middot; new lows only" : "") +
      (best ? ` &middot; best here: ${best.name} at &minus;${discountPct(best)}%` : "")
    : "No deals match.";
  applyStateToControls();
  writeHash(state);
}

function openDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) return;
  const sig = SIGNALS[deal.signal];
  detailCard.innerHTML = `
    <button class="detail-close" type="button" aria-label="Close">✕</button>
    <h2 id="detail-title">${deal.name}</h2>
    <p class="brand">${deal.brand} &middot; ${deal.category} &middot; ${deal.store}</p>
    <p class="prices">
      <span class="sale">${money(deal.sale)}</span>
      <span class="usual">${money(deal.usual)}</span>
      <span class="pct">&minus;${discountPct(deal)}%</span>
    </p>
    <p class="save-line">You save ${money(saving(deal))} off the usual price</p>
    <p><span class="sig sig-${deal.signal}">${sig.label}</span></p>
    <dl>
      <dt>Is it really a deal?</dt><dd>${deal.evidence}</dd>
      <dt>Price checked</dt><dd>${META.checkedDate}</dd>
      <dt>Source</dt><dd>${deal.source}</dd>
      ${deal.alsoAt ? `<dt>Also at</dt><dd>${deal.alsoAt}</dd>` : ""}
    </dl>
    <p class="note">${deal.note}</p>
    <p style="margin-top:16px"><a class="view-btn" href="${deal.link}" target="_blank" rel="noopener">View at ${deal.store} &nearr;</a></p>
    <p class="checked">Link opens the store's own search for this exact product — verify the live price before buying.</p>`;
  detail.hidden = false;
  detailCard.querySelector(".detail-close").addEventListener("click", closeDetail);
  detailCard.querySelector(".view-btn").addEventListener("click", (e) => e.stopPropagation());
  // Move keyboard focus into the dialog so keyboard shoppers land on Close.
  detailCard.querySelector(".detail-close").focus();
}

function closeDetail() {
  detail.hidden = true;
  state.deal = "";
  writeHash(state);
}

grid.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (link) return; // let the store link work
  const card = e.target.closest(".card");
  if (!card) return;
  state.deal = card.dataset.deal;
  writeHash(state);
  openDetail(state.deal);
});

grid.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".card");
  if (!card || e.target.closest("a")) return;
  e.preventDefault();
  state.deal = card.dataset.deal;
  writeHash(state);
  openDetail(state.deal);
});

detail.addEventListener("click", (e) => {
  if (e.target === detail) closeDetail();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !detail.hidden) closeDetail();
});

searchInput.addEventListener("input", () => {
  state.q = searchInput.value;
  refresh();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  refresh();
});

lowsOnly.addEventListener("change", () => {
  state.lowsOnly = lowsOnly.checked;
  refresh();
});

// Header stats, compare table and method text.
const stats = statsHtml();
$("stat-deals").textContent = stats.deals;
$("stat-lows").textContent = stats.lows;
$("stat-best").textContent = stats.best;
$("stat-stores").textContent = stats.stores;
renderCompare($("compare-list"));
$("method-text").textContent = META.method;

refresh();
if (state.deal) openDetail(state.deal);
