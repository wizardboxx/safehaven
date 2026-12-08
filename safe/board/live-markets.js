// js/live-markets.js

async function updateCryptoPrices() {
  // Bypassing browser local network interface headers securely using an open JSON endpoint proxy node
  const targetUrl = 'https://coincap.io';
  const proxyUrl = 'https://allorigins.win' + encodeURIComponent(targetUrl);

  try {
    const response = await fetch(proxyUrl);
    if (!response.ok) throw new Error("CORS proxy stream interruption mapping database.");
    
    const wrapper = await response.json();
    const result = JSON.parse(wrapper.contents);
    const data = result.data;
    
    if (!data || !Array.isArray(data)) return;

    data.forEach(coin => {
      // Normalize unique element tracking IDs
      let targetId = coin.id;
      if (targetId === 'binance-coin') targetId = 'binancecoin';
      if (targetId === 'ripple') targetId = 'xrp';
      if (targetId === 'polygon') targetId = 'matic';
      
      const row = document.querySelector(`tr[data-coin="${targetId}"]`);
      if (!row) return;

      const priceCell = row.querySelector('.live-price');
      const changeCell = row.querySelector('.live-change');
      const volumeCell = row.querySelector('.live-volume');
      const mcapCell = row.querySelector('.live-mcap');

      // 1. Process and format asset prices
      if (priceCell) {
        const price = parseFloat(coin.priceUsd);
        priceCell.textContent = new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: price < 1 ? 4 : 2
        }).format(price);
      }

      // 2. Format 24h market swing percentages and swap visual CSS classes
      let processedChange = 0;
      if (changeCell) {
        processedChange = parseFloat(coin.changePercent24Hr);
        changeCell.textContent = `${processedChange >= 0 ? '+' : ''}${processedChange.toFixed(2)}%`;
        changeCell.className = `change-cell live-change text-right ${processedChange >= 0 ? 'positive' : 'negative'}`;
      }

      // 3. Format total transaction volumes
      if (volumeCell) {
        volumeCell.textContent = formatLargeNumbers(parseFloat(coin.volumeUsd24Hr));
      }

      if (mcapCell) {
        mcapCell.textContent = formatLargeNumbers(parseFloat(coin.marketCapUsd));
      }

      // 4. Stream modifications to side widget rows
      updateTrendingWidget(targetId, processedChange);
    });

  } catch (error) {
    console.warn("Pricing synchronization dropped. Using fallback context.", error);
  }
}

// Bind live changes to right column items
function updateTrendingWidget(coinId, changeVal) {
  let elementId = '';
  if (coinId === 'bitcoin') elementId = 'trend-btc-pct';
  if (coinId === 'solana') elementId = 'trend-sol-pct';
  if (coinId === 'dogecoin') elementId = 'trend-doge-pct';
  if (coinId === 'polkadot') elementId = 'trend-dot-pct';
  if (coinId === 'cardano') elementId = 'trend-ada-pct';

  const trendContainer = document.getElementById(elementId);
  if (trendContainer) {
    trendContainer.textContent = `${changeVal >= 0 ? '+' : ''}${changeVal.toFixed(2)}%`;
    trendContainer.className = `trending-change ${changeVal >= 0 ? 'positive' : 'negative'}`;
  }
}

// Utility to cleanly represent short numbers
function formatLargeNumbers(num) {
  if (!num) return '--';
  if (num >= 1e12) return `$${(num / 1e12).toFixed(1)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(1)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  return `$${Math.round(num).toLocaleString()}`;
}

// Fetch live items immediately on load, then poll every 15 seconds
document.addEventListener("DOMContentLoaded", () => {
  updateCryptoPrices();
  setInterval(updateCryptoPrices, 15000); 
});