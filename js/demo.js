// demo.js — Realistic demo data generator for all chains

function randHex(n) {
  return [...Array(n)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

function randBase58(n) {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  return [...Array(n)].map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function timeAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 2) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function generateTx(chain, meta) {
  const types = chain === 'solana'
    ? ['in', 'out', 'swap', 'swap']
    : chain === 'sui'
    ? ['in', 'out', 'object', 'object']
    : chain === 'bitcoin'
    ? ['in', 'out']
    : ['in', 'out', 'out'];

  const type = types[Math.floor(Math.random() * types.length)];
  const useNative = Math.random() > 0.4;
  const symbol = useNative ? meta.symbol
    : (meta.tokens.length ? meta.tokens[Math.floor(Math.random() * meta.tokens.length)] : meta.symbol);

  let hash;
  if (chain === 'solana') hash = randBase58(44);
  else if (chain === 'bitcoin') hash = randHex(64);
  else hash = '0x' + randHex(32);

  const amount = symbol === 'USDC' || symbol === 'USDT' || symbol === 'BUSD'
    ? (Math.random() * 2000 + 10).toFixed(2)
    : (Math.random() * 2 + 0.001).toFixed(4);

  const extra = {};
  if (chain === 'solana') extra.slot = Math.floor(Math.random() * 1e8 + 2.5e8);
  if (chain === 'sui')    extra.checkpoint = Math.floor(Math.random() * 1e7 + 3e7);
  if (chain === 'bitcoin') extra.block = Math.floor(Math.random() * 1000 + 828000);

  return {
    hash,
    type,
    amount,
    symbol,
    time: Date.now() - Math.random() * 86400000 * 4,
    ...extra,
  };
}

function generateDemoData(chain) {
  const meta = CHAINS[chain];
  const raw = (Math.random() * 8 + 0.05);
  const balance = raw.toFixed(chain === 'bitcoin' ? 6 : 4);
  const balUsd = (raw * meta.priceUsd).toFixed(2);
  const txCount = Math.floor(Math.random() * 600 + 15);
  const gasSpent = chain === 'bitcoin'
    ? null
    : (Math.random() * 0.08 + 0.001).toFixed(chain === 'solana' ? 4 : 5);

  const txns = Array.from({ length: 7 }, () => generateTx(chain, meta));

  const tokens = meta.tokens.map(name => {
    const isStable = ['USDC','USDT','BUSD'].includes(name);
    return {
      name,
      standard: meta.tokenStandard || 'ERC-20',
      balance: isStable
        ? (Math.random() * 8000 + 50).toFixed(2)
        : (Math.random() * 500 + 1).toFixed(3),
    };
  });

  return { balance, balUsd, txCount, gasSpent, txns, tokens, meta, chain, endpoint: meta.tatumEndpoint, _demo: true };
}
