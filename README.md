# Other You

**Somewhere, a version of you never sold. We found them.**

Paste a Solana wallet. Your real trade history splits into three timelines:

- **Reality You**: what actually happened.
- **Diamond You**: every sell undone. You held everything.
- **Oracle You**: every sell moved to the highest price that came after it. This is a hindsight what-if (nobody knows the top in the moment): it measures what your sells left on the table, not a strategy.

Then see your biggest regret and your best escape, learn what your trades say about your habits, buy back a bag you sold with one Solana swap, and share your multiverse as a card.

**Live:** https://otheryou.vercel.app

**Demo video:** https://x.com/AlphVibes/status/2131006022445944840

No wallet? Click one of the three demo wallets on the home page: The Paper Hands, The Lucky Escape and The Big Swing.

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) (Consumer Apps track) by CoinGecko API and Superteam. New project, built from 1 Dec 2026.

## Screenshots

| The three of you | The race |
| --- | --- |
| ![Three timelines](docs/screenshots/three-of-you.png) | ![Race chart](docs/screenshots/race.png) |
| **Rejoin a timeline** | **Share cards** |
| ![Rejoin](docs/screenshots/rejoin.png) | ![Share card](docs/screenshots/share.png) |

## How CoinGecko API is used

CoinGecko data drives every number in the app. All calls run on the server; the key never reaches the browser.

| Endpoint | What it powers |
| --- | --- |
| [Trades by wallet address](https://docs.coingecko.com/reference/wallet-trades) | The wallet's full swap history, in 30-day windows, about a year back. Becomes every buy and sell in the three timelines. |
| [Token OHLCV](https://docs.coingecko.com/reference/token-ohlcv-token-address) | Daily closes for each traded token. Values each timeline day by day, finds the peak for Oracle You, and checks each sell against the price a week later for the Habit Coach. |
| [Tokens data by addresses](https://docs.coingecko.com/reference/tokens-data-contract-addresses) | Token names and symbols, so people see $BONK instead of a mint address. |
| [Trending pools](https://docs.coingecko.com/reference/trending-pools-network) and pool trades | Used by `scripts/find-demo-wallets.ps1` to find real, active wallets for demo mode. |

Long-tail coverage matters here: most wallets trade small onchain tokens that only show up through CoinGecko's onchain data.

## How Solana is used

- **Onchain data:** every timeline is built from the wallet's real Solana swaps.
- **Wallet connect:** Phantom, Solflare, Backpack and other Wallet Standard wallets via `@solana/wallet-adapter`.
- **Rejoin the Timeline:** a real SOL-to-token swap through Jupiter's Swap API. The server requests an order, the user signs in their wallet, Jupiter lands the transaction, and the app links it on Solscan. Every swap needs the user's approval, and each is capped at 5 SOL.

## How the numbers work

All three timelines share the same buys. They only differ in what each sell became:

- Reality = tokens still held at today's price + cash in from sells - cash out on buys
- Diamond = Reality + (value today of every sold token - what each sell paid)
- Oracle = Reality + (highest close after each sell - what each sell paid)

Each timeline is net profit or loss from swaps, so a losing wallet shows a negative number.

The verdict compares Diamond with Reality:

| Verdict | When |
| --- | --- |
| Certified Paper Hands | Holding everything would have beaten your real result by a lot |
| Accidental Genius | Your sells beat holding, and you are in profit |
| Damage Control | Your sells beat holding, but you are still at a loss |
| Balanced Trader | Selling and holding come out close |

SOL, USDC and USDT count as cash. A wallet that trades like a bot (a month too large to read in full, or over 3,000 trades) is refused rather than shown with partial, wrong numbers. Engine tests live in `src/lib/engine.test.ts`.

## Run it locally

Requires Node.js 20+ and a CoinGecko API key (Analyst plan or above).

```bash
git clone https://github.com/Adeolu05/other-you.git
cd other-you
npm install
cp .env.example .env.local   # then add your COINGECKO_API_KEY
npm run dev                  # http://localhost:3000
npm test                     # engine tests (16)
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Yes | CoinGecko Pro API key |
| `JUPITER_API_KEY` | No | Higher Jupiter rate limits; works keyless |

## Demo mode and saved results

The three demo wallets always try live CoinGecko data first. If live data takes more than 12 seconds, or the API key is unavailable, the app serves a saved copy of that wallet's result from `src/data/demo/` and labels it "Saved demo result" with the date it was saved. Any other wallet always uses live data. Refresh the saved copies with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\snapshot-demos.ps1
```

## Stack

Next.js 16, TypeScript, Tailwind CSS, Recharts, Zod, `next/og` for share cards, Solana wallet adapter, Jupiter Swap API, Vitest. Deployed on Vercel.

## Security

- API keys stay on the server and in `.env.local`, which git ignores.
- Every API input is validated with Zod: wallet and mint formats, swap amount range, card parameters.
- Token names from creators are cleaned before display (HTML and hidden direction characters removed).
- Production errors never expose internal details.
- `npm audit`: 0 vulnerabilities (two old transitive dependencies are patched through `overrides`).

## Data and disclaimer

Price and trade data by [CoinGecko](https://www.coingecko.com/en/api). Swaps by [Jupiter](https://jup.ag). Not financial advice.

## License

[MIT](LICENSE) © 2026 David Peluola
