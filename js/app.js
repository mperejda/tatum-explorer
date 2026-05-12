// app.js — Main controller: chain selection, lookup, state

let selectedChain = 'ethereum';

const ADDRESS_PATTERNS = {
  ethereum: /^0x[0-9a-fA-F]{40}$/,
  polygon:  /^0x[0-9a-fA-F]{40}$/,
  bsc:      /^0x[0-9a-fA-F]{40}$/,
  base:     /^0x[0-9a-fA-F]{40}$/,
  arbitrum: /^0x[0-9a-fA-F]{40}$/,
  solana:   /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  sui:      /^0x[0-9a-fA-F]{64}$/,
  bitcoin:  /^(1|3|bc1)[a-zA-HJ-NP-Z0-9]{25,62}$/,
};

// ── Chain Selection ──────────────────────────────────────────────────────────
document.getElementById('chainList').addEventListener('click', e => {
  const btn = e.target.closest('.chain-item');
  if (!btn) return;

  document.querySelectorAll('.chain-item').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedChain = btn.dataset.chain;

  const meta = CHAINS[selectedChain];
  document.getElementById('searchPrefix').textContent = meta.searchPrefix;
  document.getElementById('addrHint').textContent = meta.addrHint;
  document.getElementById('addrInput').placeholder = meta.addrExample;

  const addr = document.getElementById('addrInput').value.trim();
  if (addr) lookup();
});

// ── Lookup ───────────────────────────────────────────────────────────────────
async function lookup() {
  const raw = document.getElementById('addrInput').value.trim();

  let addr;
  if (!raw) {
    if (!isDemo()) {
      renderError('Enter a wallet address to query.');
      return;
    }
    addr = CHAINS[selectedChain].addrExample;
    document.getElementById('addrInput').value = addr;
  } else {
    addr = raw;
    const pattern = ADDRESS_PATTERNS[selectedChain];
    if (pattern && !pattern.test(addr)) {
      renderError(`Invalid ${CHAINS[selectedChain].name} address format.`);
      return;
    }
  }

  const lb = document.getElementById('loadingBar');
  lb.classList.add('active');
  document.getElementById('results').innerHTML = `
    <div class="empty-state">
      <div class="empty-text">
        <div class="empty-title">QUERYING ${selectedChain.toUpperCase()}…</div>
        <div class="empty-sub">Fetching via Tatum unified API</div>
      </div>
    </div>`;

  try {
    const data = await fetchChainData(selectedChain, addr);
    renderResults(addr, data);
    if (data._demo) {
      document.getElementById('results').insertAdjacentHTML(
        'afterbegin',
        '<div style="background:#1a1a00;border:1px solid #555500;color:#aaaa00;font-size:0.7rem;font-family:monospace;padding:0.4rem 0.8rem;margin-bottom:0.75rem;letter-spacing:0.05em">⚠ DEMO DATA — Enter a Tatum API key to query live data</div>'
      );
    }
  } catch (err) {
    renderError(`Failed to fetch data: ${err.message}`);
  } finally {
    lb.classList.remove('active');
  }
}

// ── Keyboard and button ───────────────────────────────────────────────────────
document.getElementById('addrInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') lookup();
});

document.getElementById('lookupBtn').addEventListener('click', lookup);

// ── API key: persist to localStorage and update status badge ─────────────────
function updateKeyStatus() {
  const key = document.getElementById('apiKeyInput').value.trim();
  const statusText = document.querySelector('.status-text');
  if (key) {
    statusText.textContent = 'LIVE — API KEY SET';
    statusText.style.color = '#39ff7a';
    localStorage.setItem('tatum_api_key', key);
  } else {
    statusText.textContent = 'LIVE — DEMO MODE';
    statusText.style.color = '';
    localStorage.removeItem('tatum_api_key');
  }
}

document.getElementById('apiKeyInput').addEventListener('input', updateKeyStatus);

// ── Restore API key on load: config.js constant takes priority, then localStorage
(function restoreApiKey() {
  const key = (typeof CONFIG !== 'undefined' && CONFIG.TATUM_API_KEY)
    || localStorage.getItem('tatum_api_key')
    || '';
  if (key) {
    document.getElementById('apiKeyInput').value = key;
    updateKeyStatus();
  }
})();
