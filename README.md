# Tatum Explorer — Multi-Chain Wallet Dashboard (POC)

A proof-of-concept multi-chain wallet explorer using [Tatum's unified blockchain API](https://tatum.io).

## Features

- **8 chains supported**: Ethereum, Polygon, BNB Chain, Base, Arbitrum, Solana, Sui, Bitcoin
- **3 VM paradigms**: EVM, SVM (Solana), Move VM (Sui), UTXO (Bitcoin)
- **Unified data layer**: One API interface for all chains via Tatum
- **Live or demo mode**: Works out-of-the-box with demo data; drop in your Tatum API key for live queries
- **Queries**: Native balance, USD value, transaction history, token holdings

## Getting Started

### 1. Open locally

Just open `index.html` in your browser — no build step needed.

```bash
open index.html
# or
python3 -m http.server 3000  # then visit http://localhost:3000
```

### 2. Add your Tatum API key

Get a free key at https://tatum.io, then paste it into the **API CONFIG** field in the sidebar.

Without a key, the app runs in demo mode with realistic simulated data.

## Project Structure

```
tatum-explorer/
├── index.html          # Entry point
├── css/
│   └── style.css       # All styles
├── js/
│   ├── chains.js       # Chain metadata & Tatum endpoint config
│   ├── demo.js         # Demo data generator
│   ├── api.js          # Tatum API integration
│   ├── render.js       # DOM rendering
│   └── app.js          # App controller
└── README.md
```

## Tatum API Endpoints Used

| Chain    | Balance Endpoint                                   |
|----------|----------------------------------------------------|
| EVM      | `GET /v3/blockchain/token/balance/{chain}/{addr}`  |
| Solana   | `GET /v3/solana/account/balance/{addr}`            |
| Sui      | `GET /v3/sui/account/balance/{addr}`               |
| Bitcoin  | `GET /v3/bitcoin/address/balance/{addr}`           |

## Why Tatum vs Raw RPC?

Raw RPC requires per-chain integration: Solana speaks `getAccountInfo`, Ethereum speaks `eth_getBalance`, Sui uses Move object queries — totally different shapes and protocols. Tatum normalizes this into a single API layer with:

- Unified JSON response format across all chains
- Built-in failover, geo load balancing, and health monitoring
- MEV protection on supported chains
- Sub-30ms Solana RPC latency (independently benchmarked)
- Historical balance API (ETH + BTC)
- Webhook notifications across chains

## Extending This POC

- **NFT portfolio**: Use `/v3/nft/address/balance/{chain}/{addr}`
- **Historical balance**: Use Tatum's Historical Balance API (ETH/BTC)
- **Webhooks**: Subscribe to address events with `POST /v3/subscription`
- **Token prices**: Use `/v3/tatum/rate/{currency}` for real-time prices
- **Multi-wallet**: Add a wallet list to the sidebar and aggregate totals

## License

MIT — free to use and modify.
