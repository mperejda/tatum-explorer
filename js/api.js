// api.js — Tatum API integration

const TATUM_BASE = 'https://api.tatum.io/v3';
const CG_PRICE_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,matic-network,binancecoin,solana,sui&vs_currencies=usd';

function getTatumApiKey() {
  return document.getElementById('apiKeyInput').value.trim() || null;
}

function isDemo() {
  return !getTatumApiKey();
}

async function tatumFetch(path) {
  const key = getTatumApiKey();
  const res = await fetch(`${TATUM_BASE}${path}`, {
    headers: key ? { 'x-api-key': key } : {},
  });
  if (!res.ok) throw new Error(`Tatum API error: ${res.status}`);
  return res.json();
}

async function tatumPost(path, body) {
  const key = getTatumApiKey();
  const res = await fetch(`${TATUM_BASE}${path}`, {
    method: 'POST',
    headers: { ...(key ? { 'x-api-key': key } : {}), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Tatum API error: ${res.status}`);
  return res.json();
}

// ─── Live prices (CoinGecko free tier, 5-min cache) ─────────────────────────
const _priceCache = { data: null, ts: 0 };

async function fetchLivePrices() {
  if (_priceCache.data && Date.now() - _priceCache.ts < 5 * 60 * 1000) {
    return _priceCache.data;
  }
  try {
    const res = await fetch(CG_PRICE_URL);
    if (!res.ok) return null;
    const raw = await res.json();
    _priceCache.data = raw;
    _priceCache.ts = Date.now();
    return raw;
  } catch {
    return null;
  }
}

function resolvePrice(prices, priceId) {
  return prices?.[priceId]?.usd ?? null;
}

function toUsd(balance, price) {
  return price != null ? (parseFloat(balance) * price).toFixed(2) : null;
}

// ─── EVM chains (ETH, MATIC, BSC, BASE, ARB) ───────────────────────────────
async function fetchEvm(chain, address, price) {
  const meta = CHAINS[chain];
  const p = meta.tatumV3Path;

  const balData = await tatumFetch(`/${p}/account/balance/${address}`);
  const rawBalance = parseFloat(balData.balance || '0');
  const balance = (rawBalance / Math.pow(10, meta.decimals)).toFixed(4);
  const balUsd = toUsd(balance, price);

  let txns = [];
  try {
    const txData = await tatumFetch(`/${p}/transaction/address/${address}?pageSize=7`);
    txns = (Array.isArray(txData) ? txData : []).slice(0, 7).map(t => ({
      hash: t.hash || '',
      type: (t.from || '').toLowerCase() === address.toLowerCase() ? 'out' : 'in',
      amount: (parseFloat(t.value || '0') / Math.pow(10, meta.decimals)).toFixed(4),
      symbol: meta.symbol,
      time: t.timestamp || Date.now(),
    }));
  } catch (_) {}

  return { balance, balUsd, txCount: '—', gasSpent: '—', txns, tokens: [], meta, chain, endpoint: `api.tatum.io/v3/${p}/account/balance` };
}

// ─── Solana ─────────────────────────────────────────────────────────────────
async function getSolTxDelta(signature, address) {
  try {
    const data = await tatumPost('/blockchain/node/SOL', {
      jsonrpc: '2.0', id: 1,
      method: 'getTransaction',
      params: [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
    });
    const tx = data.result;
    if (!tx) return null;
    const keys = tx.transaction?.message?.accountKeys || [];
    const idx = keys.findIndex(k => (k.pubkey || k) === address);
    if (idx === -1) return null;
    const pre = tx.meta?.preBalances?.[idx] ?? 0;
    const post = tx.meta?.postBalances?.[idx] ?? 0;
    return (post - pre) / 1e9;
  } catch {
    return null;
  }
}

async function fetchSolana(address, price) {
  const meta = CHAINS.solana;

  const balData = await tatumFetch(`/solana/account/balance/${address}`);
  const balance = parseFloat(balData.balance || '0').toFixed(4);
  const balUsd = toUsd(balance, price);

  let txns = [];
  try {
    const sigsData = await tatumPost('/blockchain/node/SOL', {
      jsonrpc: '2.0', id: 1,
      method: 'getSignaturesForAddress',
      params: [address, { limit: 7 }],
    });
    const sigs = (sigsData.result || []).slice(0, 7);
    const deltas = await Promise.all(sigs.map(t => getSolTxDelta(t.signature, address)));
    txns = sigs.map((t, i) => {
      const delta = deltas[i];
      return {
        hash: t.signature || '',
        type: t.err ? 'failed' : delta === null ? 'confirmed' : delta >= 0 ? 'in' : 'out',
        amount: delta === null ? '—' : Math.abs(delta).toFixed(4),
        symbol: 'SOL',
        time: (t.blockTime || 0) * 1000,
        slot: t.slot,
      };
    });
  } catch (_) {}

  return { balance, balUsd, txCount: '—', gasSpent: '—', txns, tokens: [], meta, chain: 'solana', endpoint: 'api.tatum.io/v3/solana/account/balance' };
}

// ─── Sui ────────────────────────────────────────────────────────────────────
async function fetchSui(address, price) {
  const meta = CHAINS.sui;

  const balData = await tatumFetch(`/sui/account/balance/${address}`);
  const balance = (parseFloat(balData.balance || '0') / 1e9).toFixed(4);
  const balUsd = toUsd(balance, price);

  let txns = [];
  try {
    const txData = await tatumFetch(`/sui/account/transactions/${address}?pageSize=7`);
    txns = (Array.isArray(txData) ? txData : []).slice(0, 7).map(t => ({
      hash: t.digest || t.txId || '',
      type: t.type === 'INCOMING' ? 'in' : t.type === 'OBJECT' ? 'object' : 'out',
      amount: (parseFloat(t.amount || '0') / 1e9).toFixed(4),
      symbol: t.tokenSymbol || 'SUI',
      time: t.timestamp || Date.now(),
      checkpoint: t.checkpoint,
    }));
  } catch (_) {}

  return { balance, balUsd, txCount: '—', gasSpent: '—', txns, tokens: [], meta, chain: 'sui', endpoint: 'api.tatum.io/v3/sui/account/balance' };
}

// ─── Bitcoin ─────────────────────────────────────────────────────────────────
async function fetchBitcoin(address, price) {
  const meta = CHAINS.bitcoin;

  const balData = await tatumFetch(`/bitcoin/address/balance/${address}`);
  const balance = (parseFloat(balData.incoming || '0') - parseFloat(balData.outgoing || '0')).toFixed(6);
  const balUsd = toUsd(balance, price);

  let txns = [];
  try {
    const txData = await tatumFetch(`/bitcoin/transaction/address/${address}?pageSize=7`);
    txns = (Array.isArray(txData) ? txData : []).slice(0, 7).map(t => {
      const isSent = (t.inputs || []).some(i => i.address === address);
      const type = isSent ? 'out' : 'in';
      const amount = isSent
        ? (t.outputs || []).filter(o => o.address !== address).reduce((s, o) => s + parseFloat(o.value || '0'), 0).toFixed(6)
        : (t.outputs || []).filter(o => o.address === address).reduce((s, o) => s + parseFloat(o.value || '0'), 0).toFixed(6);
      return { hash: t.hash || '', type, amount, symbol: 'BTC', time: (t.time || 0) * 1000, block: t.blockNumber };
    });
  } catch (_) {}

  return { balance, balUsd, txCount: '—', gasSpent: null, txns, tokens: [], meta, chain: 'bitcoin', endpoint: 'api.tatum.io/v3/bitcoin/address/balance' };
}

// ─── Main dispatcher ─────────────────────────────────────────────────────────
async function fetchChainData(chain, address) {
  if (isDemo()) {
    await new Promise(r => setTimeout(r, 500 + Math.random() * 400));
    return generateDemoData(chain);
  }

  const prices = await fetchLivePrices();
  const price = resolvePrice(prices, CHAINS[chain].priceId);

  if (chain === 'solana')  return fetchSolana(address, price);
  if (chain === 'sui')     return fetchSui(address, price);
  if (chain === 'bitcoin') return fetchBitcoin(address, price);
  return fetchEvm(chain, address, price);
}
