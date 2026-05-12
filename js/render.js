// render.js — DOM rendering helpers

function fmtTime(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 2) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function txTypeLabel(type) {
  return { in: 'RECEIVED', out: 'SENT', swap: 'SWAP', object: 'OBJECT', confirmed: 'CONFIRMED', failed: 'FAILED' }[type] || type.toUpperCase();
}

function renderResults(address, d) {
  const { balance, balUsd, txCount, gasSpent, txns, tokens, meta, chain, endpoint } = d;

  // ── Balance Card ──────────────────────────────────────────────────────────
  let chainSpecificMetric = '';
  if (chain === 'solana' && txns[0]?.slot) {
    chainSpecificMetric = `<div class="metric-cell">
      <div class="metric-label">LATEST SLOT</div>
      <div class="metric-value small">${txns[0].slot.toLocaleString()}</div>
    </div>`;
  } else if (chain === 'sui' && txns[0]?.checkpoint) {
    chainSpecificMetric = `<div class="metric-cell">
      <div class="metric-label">CHECKPOINT</div>
      <div class="metric-value small">${txns[0].checkpoint.toLocaleString()}</div>
    </div>`;
  } else if (chain === 'bitcoin' && txns[0]?.block) {
    chainSpecificMetric = `<div class="metric-cell">
      <div class="metric-label">BLOCK HEIGHT</div>
      <div class="metric-value small">${txns[0].block.toLocaleString()}</div>
    </div>`;
  } else {
    chainSpecificMetric = `<div class="metric-cell">
      <div class="metric-label">TATUM CHAIN</div>
      <div class="metric-value small">${meta.tatumChain}</div>
    </div>`;
  }

  const balanceCard = `
    <div class="card balance-card">
      <div class="card-header">
        <span class="card-title">WALLET OVERVIEW</span>
        <span class="vm-badge ${meta.vm}">${meta.vmLabel}</span>
      </div>
      <div class="balance-address">${address}</div>
      <div class="balance-main">
        <div>
          <div class="balance-native">${balance}<span class="sym">${meta.symbol}</span></div>
        </div>
        ${balUsd != null ? `<div class="balance-usd">$${parseFloat(balUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</div>` : ''}
      </div>
    </div>`;

  // ── Metrics Row ───────────────────────────────────────────────────────────
  const metricsRow = `
    <div class="metrics-row">
      <div class="metric-cell">
        <div class="metric-label">TRANSACTIONS</div>
        <div class="metric-value">${typeof txCount === 'number' ? txCount.toLocaleString() : txCount}</div>
      </div>
      <div class="metric-cell">
        <div class="metric-label">${gasSpent === null ? 'UTXO MODEL' : 'GAS SPENT'}</div>
        <div class="metric-value small">${gasSpent === null ? 'N/A' : gasSpent === '—' ? '—' : `${gasSpent} ${meta.symbol}`}</div>
      </div>
      ${chainSpecificMetric}
    </div>`;

  // ── Transactions Card ─────────────────────────────────────────────────────
  const txRows = txns.length === 0
    ? '<tr><td colspan="4" style="text-align:center;opacity:0.4;padding:1.5rem 0">No transactions found</td></tr>'
    : txns.map(t => {
    const amtClass = t.type === 'in' ? 'pos' : t.type === 'out' ? 'neg' : '';
    const amtPrefix = t.type === 'in' ? '+' : t.type === 'out' ? '-' : '';
    const shortHash = t.hash.length > 18 ? t.hash.slice(0, 18) + '…' : t.hash;
    return `<tr>
      <td class="tx-hash">${shortHash}</td>
      <td><span class="tx-type-badge ${t.type}">${txTypeLabel(t.type)}</span></td>
      <td class="tx-amount ${amtClass}">${amtPrefix}${t.amount} ${t.symbol}</td>
      <td class="tx-time">${fmtTime(t.time)}</td>
    </tr>`;
  }).join('');

  const txCard = `
    <div class="card">
      <div class="card-header">
        <span class="card-title">RECENT TRANSACTIONS</span>
      </div>
      <table class="tx-table">
        <thead>
          <tr>
            <th>HASH</th>
            <th>TYPE</th>
            <th style="text-align:right">AMOUNT</th>
            <th style="text-align:right">TIME</th>
          </tr>
        </thead>
        <tbody>${txRows}</tbody>
      </table>
    </div>`;

  // ── Tokens Card ───────────────────────────────────────────────────────────
  let tokensCard = '';
  if (tokens.length > 0) {
    const tokenCells = tokens.map(t => `
      <div class="token-cell">
        <div class="token-cell-name">${t.name}</div>
        <div class="token-cell-standard">${t.standard}</div>
        <div class="token-cell-amount">${parseFloat(t.balance).toLocaleString()} ${t.name}</div>
      </div>`).join('');
    tokensCard = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">TOKEN HOLDINGS</span>
        </div>
        <div class="token-grid">${tokenCells}</div>
      </div>`;
  }

  // ── Endpoint Footer ───────────────────────────────────────────────────────
  const footer = `
    <div class="endpoint-footer">
      <div class="endpoint-dot"></div>
      <div class="endpoint-label">TATUM ENDPOINT</div>
      <div class="endpoint-url">https://${endpoint || meta.tatumEndpoint}/${address.slice(0, 16)}…</div>
    </div>`;

  document.getElementById('results').innerHTML =
    `<div class="results-area">${balanceCard}${metricsRow}${txCard}${tokensCard}${footer}</div>`;
}

function renderError(msg) {
  document.getElementById('results').innerHTML = `
    <div class="empty-state">
      <div class="empty-text">
        <div class="empty-title" style="color:#ff4545">ERROR</div>
        <div class="empty-sub">${msg}</div>
      </div>
    </div>`;
}
