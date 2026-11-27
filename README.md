# Black Friday Scout

[![Black Friday deal finder](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Rank](https://make.fun/badge/black-friday-deal-finder-01/lovisnd/blackfriday-repo/rank.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![Reward](https://make.fun/badge/black-friday-deal-finder-01/lovisnd/blackfriday-repo/reward.svg)](https://make.fun/c/black-friday-deal-finder-01)

A real Black Friday deal finder for Black Friday Week 2026: **36 deals** at Amazon, Walmart, Best Buy and Target, each with its product, store, store link, sale price, usual price, discount, the date its price was checked (27 Nov 2026), the source that showed the price, and an honest signal saying whether it is really a deal (new low, strong price, routine sale, or check the fine print).

## The site

Static files under `app/` — no build step, no network requests. Open `app/index.html` in a browser, or serve it:

```sh
node serve.ts
# then open http://localhost:8080
```

Features:

- Search by product or brand
- Filters by category (Tech, Audio, Gaming, TVs, Home & Kitchen), store, minimum discount, and new lows only
- Sorting by biggest discount, biggest saving, price, or deal signal
- A "Same product, two stores" comparison (AirPods Pro 3, Beats Studio Pro, Dyson V9)
- A detail view for every deal with its evidence, source and fine print
- Filter state lives in the URL hash, so a filtered view is shareable — for example `#cat=TVs` shows only TVs, and `#deal=airpods-pro-3-amazon` opens that deal's detail view
- Phone layout at 390px wide

## How the deals were checked

Every price was read on **27 Nov 2026** at the named store or in a deals roundup that names the store. Each deal card cites its source. Store links open the store's own search for that exact product so the live price can be verified before buying. Prices and stock move fast during Black Friday week — confirm the price at checkout.

## Hand-in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entry for the [black-friday-deal-finder-01](https://make.fun/c/black-friday-deal-finder-01) competition on make.fun.

## License

MIT — see [LICENSE](LICENSE).
