# Research notes (19 Dec 2026)

## Mutton price in Bangladesh
- Dhaka kitchen markets: **goat meat ~৳1,200/kg, mutton ~৳1,300/kg**, unchanged through late 2026
  ([bdnews24, updated Sep 2026](https://bdnews24.com/business/6e5fe0c314ef)).
- A year earlier mutton was ~৳1,050/kg ([TBS, Sep 2025](https://www.tbsnews.net/node/1240131)).
- Our pricing: Black Bengal is a premium local breed, so curry cut is **৳1,350/kg**, a small premium
  over market. Boneless, chops and keema are priced higher per kg (yield loss), offal lower.
  All prices live in `data.js`.

## What Black Bengal goat meat looks like
Small-framed native goat (adult ~15–25 kg), so cuts are small. Meat is **deep brick-red, lean,
fine-grained**, with **thin creamy-white fat** and small pale bones. The package art in `art.js`
follows this: dark red pieces, light marbling, small bones, on black supermarket trays.
Cuts offered (Bangladeshi names): curry cut, raan (leg), chaap (rib chops), boneless, keema,
nalli (shank), kolija (liver), paya (trotters), mogoj (brain), bhuri (tripe).
([Wikipedia: Black Bengal goat](https://en.wikipedia.org/wiki/Black_Bengal_goat))

## VAT in Bangladesh
- Standard VAT is **15%**, with reduced rates of **5%, 7.5% and 10%** for specified trades
  ([overview](https://trykintsugi.com/sales-tax-guides/apac/bangladesh)).
- The 5% VAT on supershop sales was removed in Feb 2025; retailers pay VAT on margin
  ([TBS](https://www.tbsnews.net/economy/vat-waiver-supershops-boosts-sales-20-1099326)).
  Basic foodstuff can be exempt.
- The site shows **VAT 5%** as its own line by default. **Confirm the right rate with your
  accountant / BIN registration** and change `vatRate` in `data.js` (set 0 if exempt).

## bKash (to add later)
bKash **Tokenized Checkout** API ([bKash PGW terms](https://www.bkash.com/page/tokenized_checkout)):
1. `POST /tokenized/checkout/token/grant` (app_key, app_secret, username, password) → id_token
2. `POST /tokenized/checkout/create` (amount, invoice, callbackURL, mode "0011") → bkashURL
3. Customer pays on bkashURL, bKash redirects to callbackURL with paymentID & status
4. `POST /tokenized/checkout/execute` (paymentID) → trxID; verify with `/payment/status`
- Sandbox base: `https://tokenized.sandbox.bka.sh/v1.2.0-beta`, live: `https://tokenized.pay.bka.sh/v1.2.0-beta`
  ([reference client](https://docs.rs/crate/bkash-rs/latest/source/README.md)).
- Needs a **bKash merchant account** and a **small backend** (e.g. Cloudflare Worker / Vercel function)
  so the secrets never reach the browser. The checkout already has a disabled "bKash" option ready
  to switch on.
