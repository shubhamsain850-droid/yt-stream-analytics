/**
 * TubeMetrix — YouTube Live Stream Earning, Super Chat, Memberships & Jewels Analytics
 * Connected to live FastAPI backend on Render: https://tubemetrix-ap.onrender.com
 */

// ── Configuration ──
const API_BASE = "https://tubemetrix-ap.onrender.com/api/youtube";

// ── Currency Metadata & Live Forex Engine ──
const DEFAULT_CURRENCY_RATES = {
  "INR": 1.0,
  "USD": 86.85,
  "EUR": 94.20,
  "GBP": 110.50,
  "CAD": 63.80,
  "AUD": 56.50,
  "SGD": 64.80,
  "AED": 23.65,
  "SAR": 23.15,
  "BRL": 15.20,
  "JPY": 0.58,
  "KRW": 0.063,
  "NZD": 51.50,
  "HKD": 11.15,
  "TWD": 2.70,
  "PHP": 1.50,
  "PKR": 0.31,
  "BDT": 0.72,
  "RUB": 0.90,
  "TRY": 2.50,
  "PLN": 21.80,
  "MXN": 4.30,
  "IDR": 0.0055,
  "THB": 2.45,
  "VND": 0.0034,
  "CHF": 98.50,
  "SEK": 8.15,
  "NOK": 7.95,
  "DKK": 12.60,
  "ZAR": 4.80,
  "MYR": 19.60,
  "CLP": 0.090,
  "COP": 0.020,
  "ARS": 0.086,
  "PEN": 23.20,
  "CNY": 12.00,
  "HUF": 0.23,
  "CZK": 3.70,
  "ILS": 23.50,
  "UAH": 2.10,
  "NGN": 0.052,
  "RON": 18.90,
  "KES": 0.67,
  "EGP": 1.75,
  "QAR": 23.85
};

const CURRENCY_METADATA = {
  "INR": { name: "Indian Rupee", symbol: "₹", flag: "🇮🇳", decimals: 2 },
  "USD": { name: "US Dollar", symbol: "$", flag: "🇺🇸", decimals: 2 },
  "EUR": { name: "Euro", symbol: "€", flag: "🇪🇺", decimals: 2 },
  "GBP": { name: "British Pound", symbol: "£", flag: "🇬🇧", decimals: 2 },
  "CAD": { name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦", decimals: 2 },
  "AUD": { name: "Australian Dollar", symbol: "A$", flag: "🇦🇺", decimals: 2 },
  "SGD": { name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬", decimals: 2 },
  "AED": { name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪", decimals: 2 },
  "SAR": { name: "Saudi Riyal", symbol: "SR", flag: "🇸🇦", decimals: 2 },
  "BRL": { name: "Brazilian Real", symbol: "R$", flag: "🇧🇷", decimals: 2 },
  "JPY": { name: "Japanese Yen", symbol: "¥", flag: "🇯🇵", decimals: 0 },
  "KRW": { name: "South Korean Won", symbol: "₩", flag: "🇰🇷", decimals: 0 },
  "NZD": { name: "New Zealand Dollar", symbol: "NZ$", flag: "🇳🇿", decimals: 2 },
  "HKD": { name: "Hong Kong Dollar", symbol: "HK$", flag: "🇭🇰", decimals: 2 },
  "TWD": { name: "New Taiwan Dollar", symbol: "NT$", flag: "🇹🇼", decimals: 0 },
  "PHP": { name: "Philippine Peso", symbol: "₱", flag: "🇵🇭", decimals: 2 },
  "PKR": { name: "Pakistani Rupee", symbol: "Rs", flag: "🇵🇰", decimals: 2 },
  "BDT": { name: "Bangladeshi Taka", symbol: "৳", flag: "🇧🇩", decimals: 2 },
  "RUB": { name: "Russian Ruble", symbol: "₽", flag: "🇷🇺", decimals: 2 },
  "TRY": { name: "Turkish Lira", symbol: "₺", flag: "🇹🇷", decimals: 2 },
  "PLN": { name: "Polish Zloty", symbol: "zł", flag: "🇵🇱", decimals: 2 },
  "MXN": { name: "Mexican Peso", symbol: "Mex$", flag: "🇲🇽", decimals: 2 },
  "IDR": { name: "Indonesian Rupiah", symbol: "Rp", flag: "🇮🇩", decimals: 0 },
  "THB": { name: "Thai Baht", symbol: "฿", flag: "🇹🇭", decimals: 2 },
  "VND": { name: "Vietnamese Dong", symbol: "₫", flag: "🇻🇳", decimals: 0 },
  "CHF": { name: "Swiss Franc", symbol: "CHF ", flag: "🇨🇭", decimals: 2 },
  "SEK": { name: "Swedish Krona", symbol: "SEK ", flag: "🇸🇪", decimals: 2 },
  "NOK": { name: "Norwegian Krone", symbol: "NOK ", flag: "🇳🇴", decimals: 2 },
  "DKK": { name: "Danish Krone", symbol: "DKK ", flag: "🇩🇰", decimals: 2 },
  "ZAR": { name: "South African Rand", symbol: "ZAR ", flag: "🇿🇦", decimals: 2 },
  "MYR": { name: "Malaysian Ringgit", symbol: "RM", flag: "🇲🇾", decimals: 2 },
  "CLP": { name: "Chilean Peso", symbol: "CLP ", flag: "🇨🇱", decimals: 0 },
  "COP": { name: "Colombian Peso", symbol: "COP ", flag: "🇨🇴", decimals: 0 },
  "ARS": { name: "Argentine Peso", symbol: "ARS ", flag: "🇦🇷", decimals: 2 },
  "PEN": { name: "Peruvian Sol", symbol: "S/", flag: "🇵🇪", decimals: 2 },
  "CNY": { name: "Chinese Yuan", symbol: "CN¥", flag: "🇨🇳", decimals: 2 },
  "HUF": { name: "Hungarian Forint", symbol: "Ft", flag: "🇭🇺", decimals: 0 },
  "CZK": { name: "Czech Koruna", symbol: "CZK ", flag: "🇨🇿", decimals: 2 },
  "ILS": { name: "Israeli Shekel", symbol: "₪", flag: "🇮🇱", decimals: 2 },
  "UAH": { name: "Ukrainian Hryvnia", symbol: "₴", flag: "🇺🇦", decimals: 2 },
  "NGN": { name: "Nigerian Naira", symbol: "₦", flag: "🇳🇬", decimals: 2 },
  "RON": { name: "Romanian Leu", symbol: "RON ", flag: "🇷🇴", decimals: 2 },
  "KES": { name: "Kenyan Shilling", symbol: "KES ", flag: "🇰🇪", decimals: 2 },
  "EGP": { name: "Egyptian Pound", symbol: "EGP ", flag: "🇪🇬", decimals: 2 },
  "QAR": { name: "Qatari Riyal", symbol: "QAR ", flag: "🇶🇦", decimals: 2 }
};

// Sorted by length descending to match compound prefixes (CA$, US$, A$, MX$) before generic ($)
const SYMBOL_MAP = [
  { s: 'Mex$', c: 'MXN' }, { s: 'MX$', c: 'MXN' }, { s: 'MXN', c: 'MXN' },
  { s: 'COL$', c: 'COP' }, { s: 'COP', c: 'COP' },
  { s: 'CL$', c: 'CLP' },  { s: 'CLP', c: 'CLP' },
  { s: 'AR$', c: 'ARS' },  { s: 'ARS', c: 'ARS' },
  { s: 'US$', c: 'USD' },  { s: 'CA$', c: 'CAD' }, { s: 'C$', c: 'CAD' },
  { s: 'AU$', c: 'AUD' },  { s: 'A$', c: 'AUD' },
  { s: 'NZ$', c: 'NZD' },  { s: 'HK$', c: 'HKD' }, { s: 'NT$', c: 'TWD' },
  { s: 'SG$', c: 'SGD' },  { s: 'S$', c: 'SGD' },
  { s: 'CN¥', c: 'CNY' },  { s: 'CNY', c: 'CNY' },
  { s: 'R$', c: 'BRL' },   { s: 'BRL', c: 'BRL' },
  { s: 'PKR', c: 'PKR' },
  { s: 'BDT', c: 'BDT' },  { s: '৳', c: 'BDT' },
  { s: 'AED', c: 'AED' },  { s: 'SAR', c: 'SAR' }, { s: 'QAR', c: 'QAR' },
  { s: 'CHF', c: 'CHF' },  { s: 'SEK', c: 'SEK' }, { s: 'NOK', c: 'NOK' }, { s: 'DKK', c: 'DKK' },
  { s: 'ZAR', c: 'ZAR' },  { s: 'MYR', c: 'MYR' }, { s: 'RM', c: 'MYR' },
  { s: 'PEN', c: 'PEN' },  { s: 'S/', c: 'PEN' },
  { s: 'HUF', c: 'HUF' },  { s: 'Ft', c: 'HUF' },
  { s: 'CZK', c: 'CZK' },  { s: 'Kč', c: 'CZK' },
  { s: 'ILS', c: 'ILS' },  { s: '₪', c: 'ILS' },
  { s: 'UAH', c: 'UAH' },  { s: '₴', c: 'UAH' },
  { s: 'NGN', c: 'NGN' },  { s: '₦', c: 'NGN' },
  { s: 'RON', c: 'RON' },  { s: 'KES', c: 'KES' }, { s: 'EGP', c: 'EGP' },
  { s: 'PHP', c: 'PHP' },  { s: '₱', c: 'PHP' },
  { s: 'JP¥', c: 'JPY' },  { s: 'JPY', c: 'JPY' }, { s: '¥', c: 'JPY' },
  { s: 'KRW', c: 'KRW' },  { s: '₩', c: 'KRW' },
  { s: 'EUR', c: 'EUR' },  { s: '€', c: 'EUR' },
  { s: 'GBP', c: 'GBP' },  { s: '£', c: 'GBP' },
  { s: 'INR', c: 'INR' },  { s: '₹', c: 'INR' },  { s: 'Rs.', c: 'INR' }, { s: 'Rs', c: 'INR' },
  { s: '$', c: 'USD' },    { s: 'USD', c: 'USD' },
  { s: 'zł', c: 'PLN' },   { s: 'PLN', c: 'PLN' },
  { s: '₺', c: 'TRY' },    { s: 'TRY', c: 'TRY' },
  { s: '₽', c: 'RUB' },    { s: 'RUB', c: 'RUB' },
  { s: 'IDR', c: 'IDR' },  { s: 'Rp', c: 'IDR' },
  { s: 'THB', c: 'THB' },  { s: '฿', c: 'THB' },
  { s: 'VND', c: 'VND' },  { s: '₫', c: 'VND' }
].sort((a, b) => b.s.length - a.s.length);

// ── Application State ──
const state = {
  currentCurrency: 'INR',
  exchangeRates: { ...DEFAULT_CURRENCY_RATES },
  ratesLastUpdated: null,
  activeMode: 'single',
  activeView: 'overview',
  multiUrlQueue: [],
  processing: false,
  metrics: {
    total: 0,
    success: 0,
    failed: 0,
    noChat: 0,
    membersOnly: 0
  },
  tierPrices: {
    "Duggu’s world 🐥": 59,
    "Duggu's World 🐥": 59,
    "Special Fam 🩵": 799,
    "Special Fam ♜": 799,
    "Sweet Army 🩵": 59,
    "Wink Army 🙂": 299,
    "Shinning Fam ✨": 479,
    "Super Sponsors 🔥": 3999,
    "Level 1": 59,
    "Level 2": 159,
    "Level 3": 299,
    "Level 4": 799,
    "Level 5": 3999
  },
  discoveredTiers: new Set(),
  results: null
};

// ── YouTube Jewels Economics ──
// Official formula: 2 Jewels = 1 Ruby = $0.01 USD ($0.005 USD / Jewel).
// At default fallback FX (₹86.85/USD), 1 Jewel = ₹0.43425 (~₹0.43 net creator rate).
function getInrPerJewel() {
  const usdInr = Number((typeof FX_RATES !== 'undefined' && FX_RATES && FX_RATES.INR) || 86.85);
  return 0.005 * usdInr;
}

// ── DOM Elements ──
const elements = {
  currBtns: document.querySelectorAll('.curr-btn'),
  moreCurrencySelect: document.getElementById('moreCurrencySelect'),
  tabBtns: document.querySelectorAll('.mode-tabs .tab-btn'),
  modePanels: document.querySelectorAll('.mode-panel'),
  multiTabBadge: document.getElementById('multiTabBadge'),

  // Single Mode
  singleUrlInput: document.getElementById('singleUrlInput'),
  singleEarningsCostBar: document.getElementById('singleEarningsCostBar'),
  pasteSingleBtn: document.getElementById('pasteSingleBtn'),
  startSingleBtn: document.getElementById('startSingleBtn'),

  // Channel Mode
  channelUrlInput: document.getElementById('channelUrlInput'),
  fromDateInput: document.getElementById('fromDateInput'),
  toDateInput: document.getElementById('toDateInput'),
  presetChips: document.querySelectorAll('.preset-chip'),
  startChannelBtn: document.getElementById('startChannelBtn'),

  // Multi Mode
  multiUrlInput: document.getElementById('multiUrlInput'),
  addUrlBtn: document.getElementById('addUrlBtn'),
  queueCount: document.getElementById('queueCount'),
  batchLimitNotice: document.getElementById('batchLimitNotice'),
  batchQueueLimitText: document.getElementById('batchQueueLimitText'),
  clearAllUrlsBtn: document.getElementById('clearAllUrlsBtn'),
  urlQueueList: document.getElementById('urlQueueList'),
  earningsBatchCostBar: document.getElementById('earningsBatchCostBar'),
  startMultiBtn: document.getElementById('startMultiBtn'),

  // Processing Card
  processingCard: document.getElementById('processingCard'),
  statusTitle: document.getElementById('statusTitle'),
  processingElapsedBadge: document.getElementById('processingElapsedBadge'),
  progressPercent: document.getElementById('progressPercent'),
  progressBarFill: document.getElementById('progressBarFill'),
  statusTicker: document.getElementById('statusTicker'),
  countTotal: document.getElementById('countTotal'),
  countSuccess: document.getElementById('countSuccess'),
  countFailed: document.getElementById('countFailed'),
  countNoChat: document.getElementById('countNoChat'),
  countMembersOnly: document.getElementById('countMembersOnly'),
  earningsResumeBanner: document.getElementById('earningsResumeBanner'),
  earningsLiveCreditBar: document.getElementById('earningsLiveCreditBar'),
  earningsLiveCreditPill: document.getElementById('earningsLiveCreditPill'),
  earningsLiveMeterNote: document.getElementById('earningsLiveMeterNote'),
  pauseEarningsBatchBtn: document.getElementById('pauseEarningsBatchBtn'),
  earningsLimitBanner: document.getElementById('earningsLimitBanner'),

  // Results Section
  resultsSection: document.getElementById('resultsSection'),
  kpiGrossTotal: document.getElementById('kpiGrossTotal'),
  kpiNetTotal: document.getElementById('kpiNetTotal'),
  kpiSuperchat: document.getElementById('kpiSuperchat'),
  kpiSuperchatCount: document.getElementById('kpiSuperchatCount'),
  kpiJewels: document.getElementById('kpiJewels'),
  kpiJewelsCount: document.getElementById('kpiJewelsCount'),
  kpiMemberships: document.getElementById('kpiMemberships'),
  kpiMemberCount: document.getElementById('kpiMemberCount'),
  kpiUniqueDonors: document.getElementById('kpiUniqueDonors'),
  kpiUniqueChatters: document.getElementById('kpiUniqueChatters'),

  // Tiers Bar
  tiersBar: document.getElementById('tiersBar'),
  tiersList: document.getElementById('tiersList'),

  // Results Tabs
  resTabBtns: document.querySelectorAll('.res-tab-btn'),
  viewPanels: document.querySelectorAll('.view-panel'),
  badgeScTab: document.getElementById('badgeScTab'),
  badgeCurrencyTab: document.getElementById('badgeCurrencyTab'),
  badgeMemTab: document.getElementById('badgeMemTab'),
  badgeJewelTab: document.getElementById('badgeJewelTab'),

  // Overview Currency Summary Bar
  currencySummaryBar: document.getElementById('currencySummaryBar'),
  currencySummaryChips: document.getElementById('currencySummaryChips'),
  currencySummaryTotal: document.getElementById('currencySummaryTotal'),

  // View 5: Currencies Breakdown
  currencyCardsGrid: document.getElementById('currencyCardsGrid'),
  currenciesTableBody: document.getElementById('currenciesTableBody'),
  thConvertedBase: document.getElementById('thConvertedBase'),
  refreshRatesInViewBtn: document.getElementById('refreshRatesInViewBtn'),

  // Tables
  streamsTableBody: document.getElementById('streamsTableBody'),
  superchatTableBody: document.getElementById('superchatTableBody'),
  membershipsTableBody: document.getElementById('membershipsTableBody'),
  jewelsTableBody: document.getElementById('jewelsTableBody'),

  // Search & Export
  tableSearchInput: document.getElementById('tableSearchInput'),
  sortSelect: document.getElementById('sortSelect'),
  exportExcelBtn: document.getElementById('exportExcelBtn'),
  exportNotepadBtn: document.getElementById('exportNotepadBtn'),
  exportAllCsvBtn: document.getElementById('exportAllCsvBtn'),

  // Theme Switcher
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIcon: document.getElementById('themeIcon'),
  themeText: document.getElementById('themeText'),

  // Forex Modal
  openFxModalBtn: document.getElementById('openFxModalBtn'),
  closeFxModalBtn: document.getElementById('closeFxModalBtn'),
  fxModalBackdrop: document.getElementById('fxModalBackdrop'),
  fxRateSummary: document.getElementById('fxRateSummary'),
  fxStatusIndicator: document.getElementById('fxStatusIndicator'),
  fxLastUpdated: document.getElementById('fxLastUpdated'),
  fxRatesInputsGrid: document.getElementById('fxRatesInputsGrid'),
  syncLiveFxBtn: document.getElementById('syncLiveFxBtn'),
  saveFxRatesBtn: document.getElementById('saveFxRatesBtn'),
  resetFxRatesBtn: document.getElementById('resetFxRatesBtn')
};

// ── Initialization ──
document.addEventListener('DOMContentLoaded', () => {
  initMobileScrollHints();
  setupTheme();
  setupForexEngine();
  setupCurrencySwitcher();
  setupModeTabs();
  setupSingleMode();
  setupChannelMode();
  setupMultiMode();
  setupResultsTabs();
  setupSearchAndSort();
  setupExports();

  if (elements.pauseEarningsBatchBtn) {
    elements.pauseEarningsBatchBtn.addEventListener('click', () => {
      pauseEarningsRequested = true;
      updateEarningsLiveCreditBar(true, 'Finishing active worker stream(s) cleanly before pausing...');
    });
  }

  window.addEventListener('tubemetrix:auth-updated', (e) => {
    window.refreshMultiBatchUI?.();
    if (state.processing) {
      updateEarningsLiveCreditBar(true);
      return;
    }
    const prevUid = e?.detail?.prevUserId || null;
    const nextUid = e?.detail?.user?.id || null;
    const switchedOrSignedOut = (prevUid && prevUid !== nextUid);
    if (switchedOrSignedOut) {
      earningsCheckpointEpoch++;
      currentEarningsCheckpoint = null;
      state.results = null;
      if (elements.resultsSection) elements.resultsSection.style.display = 'none';
      if (elements.processingCard) elements.processingCard.style.display = 'none';
      renderEarningsCloudBadge('idle');
    }
    if (!currentEarningsCheckpoint || !e?.detail?.user || switchedOrSignedOut) {
      if (window.TubeMetrixAuth?.whenReady) {
        restoreSavedEarningsCheckpoint();
      }
    }
    renderEarningsPauseAndResumeBanners();
  });

  if (window.TubeMetrixAuth?.whenReady) {
    window.TubeMetrixAuth.whenReady().then(() => {
      restoreSavedEarningsCheckpoint();
      window.refreshMultiBatchUI?.();
    });
  }
});

// ── Theme Engine (YouTube Studio Dark & Light Mode) ──
function setupTheme() {
  const saved = localStorage.getItem('TubeMetrix_theme') || 'dark';
  applyTheme(saved);

  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.className = theme === 'light' ? 'light-mode' : '';
  localStorage.setItem('TubeMetrix_theme', theme);
  localStorage.setItem('theme', theme);

  const themeIcon = document.getElementById('themeIcon');
  const themeText = document.getElementById('themeText');
  if (theme === 'light') {
    if (themeIcon) themeIcon.textContent = '🌙';
    if (themeText) themeText.textContent = 'Dark';
  } else {
    if (themeIcon) themeIcon.textContent = '☀️';
    if (themeText) themeText.textContent = 'Light';
  }
}

// ── Live Daily Forex Engine & Custom Rate Overrides ──
function setupForexEngine() {
  try {
    const savedRates = localStorage.getItem('TubeMetrix_fx_rates');
    if (savedRates) {
      const parsed = JSON.parse(savedRates);
      state.exchangeRates = { ...DEFAULT_CURRENCY_RATES, ...parsed };
    }
    const savedUpdated = localStorage.getItem('TubeMetrix_fx_updated');
    if (savedUpdated) {
      state.ratesLastUpdated = savedUpdated;
    }
  } catch (e) {
    console.warn("Could not load saved forex rates:", e);
  }

  updateForexSummaryPill();
  renderForexInputsGrid();

  // Modal Open / Close
  if (elements.openFxModalBtn) {
    elements.openFxModalBtn.addEventListener('click', () => {
      renderForexInputsGrid();
      if (elements.fxModalBackdrop) elements.fxModalBackdrop.classList.add('active');
    });
  }

  if (elements.closeFxModalBtn) {
    elements.closeFxModalBtn.addEventListener('click', () => {
      if (elements.fxModalBackdrop) elements.fxModalBackdrop.classList.remove('active');
    });
  }

  if (elements.fxModalBackdrop) {
    elements.fxModalBackdrop.addEventListener('click', (e) => {
      if (e.target === elements.fxModalBackdrop) {
        elements.fxModalBackdrop.classList.remove('active');
      }
    });
  }

  // Live Sync Buttons
  if (elements.syncLiveFxBtn) {
    elements.syncLiveFxBtn.addEventListener('click', async () => {
      await fetchLiveForexRates(true);
    });
  }
  if (elements.refreshRatesInViewBtn) {
    elements.refreshRatesInViewBtn.addEventListener('click', async () => {
      await fetchLiveForexRates(true);
    });
  }

  // Save Custom Overrides
  if (elements.saveFxRatesBtn) {
    elements.saveFxRatesBtn.addEventListener('click', () => {
      if (!elements.fxRatesInputsGrid) return;
      const inputs = elements.fxRatesInputsGrid.querySelectorAll('.fx-rate-input');
      inputs.forEach(input => {
        const curr = input.dataset.curr;
        const val = parseFloat(input.value);
        if (curr && !isNaN(val) && val > 0) {
          state.exchangeRates[curr] = val;
        }
      });
      state.ratesLastUpdated = new Date().toISOString();
      localStorage.setItem('TubeMetrix_fx_rates', JSON.stringify(state.exchangeRates));
      localStorage.setItem('TubeMetrix_fx_updated', state.ratesLastUpdated);
      updateForexSummaryPill();
      if (elements.fxModalBackdrop) elements.fxModalBackdrop.classList.remove('active');
      if (state.results) renderAllResults(state.results);
    });
  }

  // Reset to Baseline
  if (elements.resetFxRatesBtn) {
    elements.resetFxRatesBtn.addEventListener('click', () => {
      state.exchangeRates = { ...DEFAULT_CURRENCY_RATES };
      state.ratesLastUpdated = null;
      localStorage.removeItem('TubeMetrix_fx_rates');
      localStorage.removeItem('TubeMetrix_fx_updated');
      renderForexInputsGrid();
      updateForexSummaryPill();
      if (state.results) renderAllResults(state.results);
    });
  }

  // Background auto-refresh if older than 12 hours
  const twelveHours = 12 * 60 * 60 * 1000;
  const isStale = !state.ratesLastUpdated || (Date.now() - new Date(state.ratesLastUpdated).getTime() > twelveHours);
  if (isStale) {
    fetchLiveForexRates(false);
  }
}

async function fetchLiveForexRates(showStatus = false) {
  if (elements.syncLiveFxBtn) {
    elements.syncLiveFxBtn.disabled = true;
    elements.syncLiveFxBtn.textContent = 'Syncing...';
  }
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!res.ok) throw new Error('Forex API response error');
    const data = await res.json();
    if (data && data.rates && data.rates.INR) {
      const usdInr = data.rates.INR;
      for (const curr in DEFAULT_CURRENCY_RATES) {
        if (curr === 'INR') {
          state.exchangeRates['INR'] = 1.0;
        } else if (data.rates[curr]) {
          const rateToInr = usdInr / data.rates[curr];
          state.exchangeRates[curr] = Math.round(rateToInr * 100) / 100;
        }
      }
      state.ratesLastUpdated = new Date().toISOString();
      localStorage.setItem('TubeMetrix_fx_rates', JSON.stringify(state.exchangeRates));
      localStorage.setItem('TubeMetrix_fx_updated', state.ratesLastUpdated);
      updateForexSummaryPill();
      renderForexInputsGrid();
      if (state.results) renderAllResults(state.results);
      if (elements.fxStatusIndicator) {
        elements.fxStatusIndicator.textContent = '● Live Daily Rates Active';
        elements.fxStatusIndicator.style.color = 'var(--yt-green)';
      }
    }
  } catch (err) {
    console.warn("Could not fetch live forex rates, using cached or default rates", err);
    if (elements.fxStatusIndicator) {
      elements.fxStatusIndicator.textContent = '● Baseline Default Rates';
      elements.fxStatusIndicator.style.color = 'var(--yt-gold)';
    }
  } finally {
    if (elements.syncLiveFxBtn) {
      elements.syncLiveFxBtn.disabled = false;
      elements.syncLiveFxBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;margin-right:6px;"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
        Sync Live Today's Rates
      `;
    }
  }
}

function updateForexSummaryPill() {
  if (elements.fxRateSummary) {
    const usd = state.exchangeRates['USD'] || DEFAULT_CURRENCY_RATES['USD'];
    const eur = state.exchangeRates['EUR'] || DEFAULT_CURRENCY_RATES['EUR'];
    const cad = state.exchangeRates['CAD'] || DEFAULT_CURRENCY_RATES['CAD'];
    elements.fxRateSummary.textContent = `$1 = ₹${usd} • €1 = ₹${eur} • C$1 = ₹${cad}`;
  }
  if (elements.fxLastUpdated) {
    if (state.ratesLastUpdated) {
      const d = new Date(state.ratesLastUpdated);
      elements.fxLastUpdated.textContent = `Last synced: ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, ${d.toLocaleDateString()}`;
    } else {
      elements.fxLastUpdated.textContent = 'Using calibrated default baseline rates';
    }
  }
}

function renderForexInputsGrid() {
  if (!elements.fxRatesInputsGrid) return;
  const currencies = Object.keys(CURRENCY_METADATA).filter(c => c !== 'INR');
  elements.fxRatesInputsGrid.innerHTML = currencies.map(curr => {
    const meta = CURRENCY_METADATA[curr] || { name: curr, symbol: curr, flag: '🌐' };
    const rate = state.exchangeRates[curr] || DEFAULT_CURRENCY_RATES[curr] || 1;
    return `
      <div class="fx-rate-item">
        <div class="fx-rate-label">
          <span class="fx-flag">${meta.flag}</span>
          <div class="fx-curr-info">
            <span class="fx-curr-name">${meta.name}</span>
            <span class="fx-curr-code">${curr} (${meta.symbol})</span>
          </div>
        </div>
        <div class="fx-input-wrap">
          <span class="fx-prefix">₹</span>
          <input type="number" step="0.01" class="fx-rate-input" data-curr="${curr}" value="${rate}">
        </div>
      </div>
    `;
  }).join('');
}

// ── Currency Switching ──
function setupCurrencySwitcher() {
  const moreSelect = document.getElementById('moreCurrencySelect');
  const applyCurrencyChoice = (curr) => {
    if (!curr || !DEFAULT_CURRENCY_RATES[curr]) return;
    state.currentCurrency = curr;
    localStorage.setItem('TubeMetrix_currency', curr);
    elements.currBtns.forEach(b => b.classList.toggle('active', b.dataset.curr === curr));
    if (moreSelect) {
      moreSelect.value = ['INR', 'USD', 'EUR'].includes(curr) ? '' : curr;
    }
    if (state.results) {
      renderAllResults(state.results);
    }
  };

  // Restore shared currency preference (synced across / and /revenue)
  const savedCurr = localStorage.getItem('TubeMetrix_currency');
  if (savedCurr && DEFAULT_CURRENCY_RATES[savedCurr]) {
    applyCurrencyChoice(savedCurr);
  }

  elements.currBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      applyCurrencyChoice(btn.dataset.curr);
    });
  });

  if (moreSelect) {
    moreSelect.addEventListener('change', () => {
      if (moreSelect.value) {
        applyCurrencyChoice(moreSelect.value);
      }
    });
  }
}

function formatCurrency(amountINR, targetCurr = state.currentCurrency) {
  if (amountINR === undefined || amountINR === null || isNaN(amountINR)) {
    amountINR = 0;
  }
  if (targetCurr === 'INR') {
    return `₹${Math.round(amountINR).toLocaleString('en-IN')}`;
  }
  const rateToInr = state.exchangeRates[targetCurr] || DEFAULT_CURRENCY_RATES[targetCurr] || 1;
  const val = amountINR / rateToInr;
  const meta = CURRENCY_METADATA[targetCurr] || { symbol: targetCurr + ' ', decimals: 2 };
  const dec = meta.decimals !== undefined ? meta.decimals : 2;
  const formatted = val.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return `${meta.symbol} ${formatted}`.trim();
}

// ── Multi-Currency Aggregator & Breakdown ──
function computeCurrencyBreakdown(superchats) {
  const groups = {};
  let grandTotalInr = 0;

  superchats.forEach(sc => {
    const curr = sc.currency || 'INR';
    const originalAmt = Number(sc.amount) || 0;
    const rateToInr = state.exchangeRates[curr] || DEFAULT_CURRENCY_RATES[curr] || 1;
    const inrAmt = (sc.amount_inr !== undefined && sc.amount_inr !== null) ? Number(sc.amount_inr) : (originalAmt * rateToInr);

    if (!groups[curr]) {
      groups[curr] = {
        currency: curr,
        count: 0,
        originalSum: 0,
        inrSum: 0,
        rateToInr: rateToInr
      };
    }
    groups[curr].count += 1;
    groups[curr].originalSum += originalAmt;
    groups[curr].inrSum += inrAmt;
    grandTotalInr += inrAmt;
  });

  const items = Object.values(groups).map(g => {
    const meta = CURRENCY_METADATA[g.currency] || { name: g.currency, symbol: g.currency, flag: '🌐', decimals: 2 };
    const sharePct = grandTotalInr > 0 ? (g.inrSum / grandTotalInr) * 100 : 0;
    const baseRate = state.exchangeRates[state.currentCurrency] || DEFAULT_CURRENCY_RATES[state.currentCurrency] || 1;
    const baseSum = g.inrSum / baseRate;
    return {
      currency: g.currency,
      name: meta.name,
      symbol: meta.symbol,
      flag: meta.flag,
      decimals: meta.decimals !== undefined ? meta.decimals : 2,
      count: g.count,
      originalSum: g.originalSum,
      inrSum: g.inrSum,
      rateToInr: g.rateToInr,
      baseSum: baseSum,
      sharePct: sharePct
    };
  });

  items.sort((a, b) => b.inrSum - a.inrSum);
  const baseRate = state.exchangeRates[state.currentCurrency] || DEFAULT_CURRENCY_RATES[state.currentCurrency] || 1;
  const grandTotalBase = grandTotalInr / baseRate;

  return {
    items,
    grandTotalInr,
    grandTotalBase,
    uniqueCurrenciesCount: items.length
  };
}

function renderCurrencyBreakdown() {
  if (!state.results || !state.results.superchats) return;
  const breakdown = computeCurrencyBreakdown(state.results.superchats);

  // 1. Update Badge on View Tab
  if (elements.badgeCurrencyTab) {
    elements.badgeCurrencyTab.textContent = breakdown.uniqueCurrenciesCount;
  }

  // 2. Render Overview Compact Bar
  if (elements.currencySummaryBar && elements.currencySummaryChips) {
    if (breakdown.items.length > 0) {
      elements.currencySummaryBar.style.display = 'block';
      elements.currencySummaryChips.innerHTML = breakdown.items.map(b => {
        const origFormatted = b.originalSum.toLocaleString('en-US', { minimumFractionDigits: b.decimals, maximumFractionDigits: b.decimals });
        return `
          <div class="csb-chip" title="${escapeHtml(b.name)}: ${b.count} donations, ~${b.sharePct.toFixed(1)}% of superchats">
            <span class="csb-flag">${b.flag}</span>
            <span class="csb-curr">${b.currency}</span>
            <span class="csb-amt">${b.symbol}${origFormatted}</span>
            <span class="csb-count">(${b.count})</span>
          </div>
        `;
      }).join('');
      if (elements.currencySummaryTotal) {
        elements.currencySummaryTotal.innerHTML = `Combined Total: <strong>${formatCurrency(breakdown.grandTotalInr)}</strong>`;
      }
    } else {
      elements.currencySummaryBar.style.display = 'none';
    }
  }

  // 3. Render View 5 Currency Cards Grid
  if (elements.currencyCardsGrid) {
    elements.currencyCardsGrid.innerHTML = breakdown.items.map(b => {
      const origFormatted = b.originalSum.toLocaleString('en-US', { minimumFractionDigits: b.decimals, maximumFractionDigits: b.decimals });
      return `
        <div class="currency-card">
          <div class="cc-header">
            <div class="cc-identity">
              <span class="cc-flag">${b.flag}</span>
              <div>
                <h4 class="cc-name">${escapeHtml(b.name)}</h4>
                <span class="cc-code">${b.currency}</span>
              </div>
            </div>
            <span class="cc-share-badge">${b.sharePct.toFixed(1)}% Share</span>
          </div>
          <div class="cc-body">
            <div class="cc-metric">
              <span class="cc-label">Original Collected</span>
              <span class="cc-orig-val">${b.symbol}${origFormatted} ${b.currency}</span>
            </div>
            <div class="cc-metric cc-highlight">
              <span class="cc-label">Equivalent in ${state.currentCurrency}</span>
              <span class="cc-base-val">${formatCurrency(b.inrSum)}</span>
            </div>
          </div>
          <div class="cc-footer">
            <span>${b.count} Superchat${b.count === 1 ? '' : 's'}</span>
            <span class="cc-rate-tag">1 ${b.currency} = ₹${b.rateToInr}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // 4. Render View 5 Currencies Table Body
  if (elements.currenciesTableBody) {
    if (elements.thConvertedBase) {
      elements.thConvertedBase.textContent = `Converted (${state.currentCurrency})`;
    }
    const rowsHtml = breakdown.items.map((b, idx) => {
      const origFormatted = b.originalSum.toLocaleString('en-US', { minimumFractionDigits: b.decimals, maximumFractionDigits: b.decimals });
      return `
        <tr>
          <td><strong>#${idx + 1}</strong></td>
          <td>
            <div class="curr-td-flex">
              <span class="fx-flag">${b.flag}</span>
              <div>
                <strong>${escapeHtml(b.name)}</strong>
                <span class="curr-subcode">${b.currency}</span>
              </div>
            </div>
          </td>
          <td><span class="pill-badge pill-red">${b.count} donations</span></td>
          <td><strong style="color:var(--yt-white); font-size:14px;">${b.symbol}${origFormatted} ${b.currency}</strong></td>
          <td><span class="rate-badge">1 ${b.currency} = ₹${b.rateToInr}</span></td>
          <td><strong class="converted-val-text">${formatCurrency(b.inrSum)}</strong></td>
          <td>
            <div class="share-cell">
              <div class="share-mini-bar"><div class="share-mini-fill" style="width:${Math.min(100, b.sharePct)}%;"></div></div>
              <span>${b.sharePct.toFixed(1)}%</span>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    const grandTotalRow = `
      <tr class="currency-grand-total-row">
        <td colspan="2"><strong>GRAND TOTAL (${breakdown.uniqueCurrenciesCount} Currencies)</strong></td>
        <td><strong>${state.results.superchats.length} donations</strong></td>
        <td>—</td>
        <td>—</td>
        <td><strong style="color:var(--yt-red); font-size:15px;">${formatCurrency(breakdown.grandTotalInr)}</strong></td>
        <td><strong>100%</strong></td>
      </tr>
    `;
    elements.currenciesTableBody.innerHTML = rowsHtml + grandTotalRow;
  }
}

// ── Mode Switching ──
function setupModeTabs() {
  elements.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.tabBtns.forEach(b => b.classList.remove('active'));
      elements.modePanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const mode = btn.dataset.mode;
      state.activeMode = mode;
      document.getElementById(`panel-${mode}`).classList.add('active');
    });
  });
}

// ── Option A (Single URL) ──
function setupSingleMode() {
  elements.pasteSingleBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) elements.singleUrlInput.value = text.trim();
    } catch {
      elements.singleUrlInput.focus();
    }
  });



  elements.startSingleBtn.addEventListener('click', () => {
    const url = elements.singleUrlInput.value.trim();
    if (!url) {
      alert('Please enter or paste a valid YouTube stream URL or video ID.');
      elements.singleUrlInput.focus();
      return;
    }
    startEarningsWithDuplicateGuard([url], null, { mode: 'single' });
  });

  // Auto-prefill URL or Channel when launched from blog / micro-landing links (?url=, ?v=, ?channel=)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const prefill = (urlParams.get('url') || urlParams.get('v') || urlParams.get('stream') || '').trim();
    if (prefill && elements.singleUrlInput) {
      elements.singleUrlInput.value = prefill;
    }
    const chPrefill = (urlParams.get('channel') || '').trim();
    if (chPrefill && elements.channelUrlInput) {
      elements.channelUrlInput.value = chPrefill;
      const chBtn = Array.from(elements.tabBtns).find(b => b.dataset.mode === 'channel');
      if (chBtn) chBtn.click();
    }
    const plPrefill = (urlParams.get('playlist') || '').trim();
    if (plPrefill) {
      const multiBtn = Array.from(elements.tabBtns).find(b => b.dataset.mode === 'multi');
      if (multiBtn) multiBtn.click();
      setTimeout(() => importPlaylistUrlsToEarningsQueue(plPrefill), 150);
    }
  } catch (_) {}
}

// ── Option B (Channel & Date Range) ──
function setupChannelMode() {
  elements.presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      elements.presetChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');

      const preset = chip.dataset.preset;
      const today = new Date();
      elements.toDateInput.value = today.toISOString().split('T')[0];

      if (preset === '7d') {
        const d = new Date();
        d.setDate(today.getDate() - 7);
        elements.fromDateInput.value = d.toISOString().split('T')[0];
      } else if (preset === '30d') {
        const d = new Date();
        d.setDate(today.getDate() - 30);
        elements.fromDateInput.value = d.toISOString().split('T')[0];
      } else if (preset === '90d') {
        const d = new Date();
        d.setDate(today.getDate() - 90);
        elements.fromDateInput.value = d.toISOString().split('T')[0];
      } else {
        elements.fromDateInput.value = '';
        elements.toDateInput.value = '';
      }
    });
  });

  const clearPresetActive = () => {
    elements.presetChips.forEach(c => c.classList.remove('active'));
  };
  if (elements.fromDateInput) elements.fromDateInput.addEventListener('input', clearPresetActive);
  if (elements.toDateInput) elements.toDateInput.addEventListener('input', clearPresetActive);

  elements.startChannelBtn.addEventListener('click', async () => {
    // Server-Verified Credits Gatekeeper (Pre-flight check before scanning channel streams)
    if (window.TubeMetrixAuth) {
      const allowed = typeof window.TubeMetrixAuth.authorizeRun === 'function'
        ? await window.TubeMetrixAuth.authorizeRun(1, { mode: 'channel', checkOnly: true })
        : window.TubeMetrixAuth.hasCredits();
      if (!allowed) {
        if (typeof window.TubeMetrixAuth.authorizeRun !== 'function') {
          window.TubeMetrixAuth.openCreditsModal();
        }
        return;
      }
    }
    const channel = elements.channelUrlInput.value.trim();
    if (!channel) {
      alert('Please enter a YouTube Channel URL, handle (@username), or stream tab URL.');
      elements.channelUrlInput.focus();
      return;
    }

    elements.startChannelBtn.disabled = true;
    elements.startChannelBtn.innerHTML = `<span>Fetching Channel Streams...</span>`;

    let fromDate = elements.fromDateInput.value || null;
    let toDate = elements.toDateInput.value || null;
    if (fromDate && toDate && fromDate > toDate) {
      const tmp = fromDate;
      fromDate = toDate;
      toDate = tmp;
      elements.fromDateInput.value = fromDate;
      elements.toDateInput.value = toDate;
    }

    try {
      const chanHeaders = window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('extract')
        : { 'Content-Type': 'application/json' };
      const resp = await fetch(`${API_BASE}/channel-streams`, {
        method: 'POST',
        headers: chanHeaders,
        body: JSON.stringify({
          channel_url: channel,
          from_date: fromDate,
          to_date: toDate,
          max_results: null
        }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined
      });

      const resJson = await resp.json();
      if (resJson.success && resJson.streams && resJson.streams.length > 0) {
        let streams = resJson.streams;
        if (fromDate || toDate) {
          streams = streams.filter(s => {
            if (!s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return false;
            if (fromDate && s.date < fromDate) return false;
            if (toDate && s.date > toDate) return false;
            return true;
          });
        }
        if (!streams.length) {
          alert('No streams found matching the specified date range on this channel.');
          return;
        }
        let urls = streams.map(s => s.url);
        startEarningsWithDuplicateGuard(urls, `Channel: ${channel} (${urls.length} Streams Found)`, { mode: 'channel', streamObjects: streams });
        return;
      } else {
        alert("No streams found matching the specified date range on this channel.");
      }
    } catch (e) {
      alert(`Error connecting to stream fetcher: ${e.message}`);
    } finally {
      elements.startChannelBtn.disabled = false;
      elements.startChannelBtn.innerHTML = `<span>Fetch Channel Streams &amp; Analyze</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>`;
    }
  });
}

function updateSingleEarningsCostBar() {
  const bar = elements.singleEarningsCostBar;
  if (!bar) return;
  const auth = window.TubeMetrixAuth;
  const loggedIn = auth?.isLoggedIn?.() || false;
  const credits = auth?.getCreditsBalance?.() ?? 0;
  const freeLeft = auth?.getFreeWeeklyRemaining?.() ?? 0;

  let toneClass = '';
  let title = '';
  let sub = '';
  let btnLabel = '';
  let btnAction = 'buy';

  if (!loggedIn) {
    toneClass = 'is-warn';
    title = '🔑 Sign In with Google — 3 Free Weekly Audits';
    sub = 'Sign in free with Google to run 3 full Super Chat & Jewels stream audits every week.';
    btnLabel = '🔑 Sign In Free (3/Wk)';
    btnAction = 'auth';
  } else if (freeLeft > 0) {
    title = `✅ Free Quota Ready (${freeLeft}/3 weekly audits left)`;
    sub = 'Full Super Chat, Membership & Jewels breakdown covered by your weekly allowance (0 Credits deducted).';
  } else if (credits < 1) {
    toneClass = 'is-danger';
    title = '⚠️ Weekly Free Limit Used (3/3) & 0 Credits Available';
    sub = 'Your 3 weekly free audits are used. Buy never-expiring Credits (1 CR = 1 Full Stream Audit) to continue.';
    btnLabel = '💎 Buy Credits';
  } else {
    title = `✅ Ready: 1 CR • ${credits} CR Available`;
    sub = 'Weekly free limit used (3/3). Credits deduct 1 CR per full Super Chat stream audit.';
  }

  bar.className = `tm-preflight-cost-bar ${toneClass}`.trim();
  bar.innerHTML = `
    <div class="tm-preflight-copy">
      <div class="tm-preflight-title">${title}</div>
      <div class="tm-preflight-sub">${sub}</div>
    </div>
    ${btnLabel ? `<button type="button" class="tm-preflight-buy-btn" id="singleEarningsPreflightBtn">${btnLabel}</button>` : ''}
  `;
  bar.style.display = 'flex';

  const btn = bar.querySelector('#singleEarningsPreflightBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      if (btnAction === 'auth') {
        auth?.openAuthModal?.('Sign in with Google to get 3 free single-stream audits every week!');
      } else {
        auth?.openCreditsModal?.('Weekly free limit reached (3/3 used). Top up Credits — 1 Credit = 1 Full Stream Audit!', { neededCredits: 1 });
      }
    });
  }
}

window.refreshSingleQuotaBars = updateSingleEarningsCostBar;

function renderEarningsBatchPreflightBar(count, credits, loggedIn) {
  const bar = elements.earningsBatchCostBar;
  if (!bar) return;
  if (count <= 0) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }

  let toneClass = '';
  let title = '';
  let sub = '';
  let btnLabel = '';
  let btnAction = 'buy';

  if (!loggedIn) {
    toneClass = 'is-warn';
    title = `🔒 Sign in & Credits Required for ${count}-Stream Batch (${count} CR Est.)`;
    sub = 'Bulk batch auditing does not use weekly free runs. 1 Credit processes 1 stream cleanly.';
    btnLabel = '🔑 Sign In / Buy Credits';
    btnAction = 'auth';
  } else if (credits === 0) {
    toneClass = 'is-danger';
    title = `⚠️ Insufficient Credits: 0 CR Available (Batch needs ${count} CR)`;
    sub = 'Top up credits before starting, or recharge now so your entire batch finishes without pausing.';
    btnLabel = `💎 Recharge Credits`;
  } else if (credits < count) {
    const missing = count - credits;
    toneClass = 'is-warn';
    title = `⚠️ Partial Balance: ${credits} CR Available, Batch Needs ${count} CR (${missing} Short)`;
    sub = `We can audit the first ${credits} stream${credits === 1 ? '' : 's'} now, auto-save progress at 0 CR, and resume later — or top up now.`;
    btnLabel = `💎 Top Up +${missing} CR`;
  } else {
    title = `✅ Ready: ${count} CR Estimated • ${credits} CR Available`;
    sub = `1 Credit deducted per stream parsed (${credits - count} CR remaining after completion).`;
  }

  bar.className = `tm-preflight-cost-bar ${toneClass}`.trim();
  bar.innerHTML = `
    <div class="tm-preflight-copy">
      <div class="tm-preflight-title">${title}</div>
      <div class="tm-preflight-sub">${sub}</div>
    </div>
    ${btnLabel ? `<button type="button" class="tm-preflight-buy-btn" id="earningsBatchPreflightBuyBtn">${btnLabel}</button>` : ''}
  `;
  bar.style.display = 'flex';

  const buyBtn = bar.querySelector('#earningsBatchPreflightBuyBtn');
  if (buyBtn) {
    buyBtn.addEventListener('click', () => {
      if (btnAction === 'auth') {
        window.TubeMetrixAuth?.openAuthModal?.(
          `Sign in with Google and buy Credits to audit ${count} stream${count === 1 ? '' : 's'} (1 CR per stream).`
        );
      } else {
        window.TubeMetrixAuth?.openCreditsModal?.(
          `Your ${count}-stream batch needs ${count} CR (current balance: ${credits} CR). Top up Credits below.`,
          { neededCredits: count }
        );
      }
    });
  }
}

// ── Option C (Multi-URL Batch - Credits System) ──
const MAX_MULTI_STREAMS = 1000;

function setupMultiMode() {
  function updateMultiBadgeAndUI() {
    const auth = window.TubeMetrixAuth;
    const credits = auth && typeof auth.getCreditsBalance === 'function' ? auth.getCreditsBalance() : 0;
    const hasCredits = credits > 0;
    const count = state.multiUrlQueue.length;
    elements.multiTabBadge.textContent = `${count} Added`;
    elements.queueCount.textContent = `${count} Added`;
    elements.startMultiBtn.disabled = count === 0;
    elements.clearAllUrlsBtn.style.display = count > 0 ? 'inline-block' : 'none';

    if (elements.batchLimitNotice) {
      if (hasCredits) {
        elements.batchLimitNotice.className = 'batch-limit-pill pro-pill';
        elements.batchLimitNotice.textContent = `💎 ${credits} Credits Available (1 Cr / stream)`;
      } else {
        elements.batchLimitNotice.className = 'batch-limit-pill';
        elements.batchLimitNotice.textContent = '💎 Credits Required (No Free Quota)';
      }
    }
    if (elements.batchQueueLimitText) {
      const estCredits = count > 0 ? count : 0;
      elements.batchQueueLimitText.textContent = `Streams in Batch (${count} Added • ${estCredits} Credit${estCredits === 1 ? '' : 's'} Est.)`;
    }

    renderEarningsBatchPreflightBar(count, credits, auth?.isLoggedIn?.() || false);

    if (count === 0) {
      elements.urlQueueList.innerHTML = `
        <div class="empty-queue-hint">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          <span>No streams added yet. Paste YouTube URLs above and click <strong>"Add Stream"</strong> (${hasCredits ? `💎 ${credits} Credits Ready` : 'Requires Credits • No Free Quota'}).</span>
        </div>`;
      return;
    }

    elements.urlQueueList.innerHTML = state.multiUrlQueue.map((item, idx) => `
      <div class="queue-item">
        <div class="queue-item-info">
          <span class="queue-item-num">#${idx + 1}</span>
          <span class="queue-item-url" title="${item}">${item}</span>
        </div>
        <button class="queue-item-remove" data-idx="${idx}" type="button" title="Remove stream">&times;</button>
      </div>
    `).join('');

    elements.urlQueueList.querySelectorAll('.queue-item-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.idx, 10);
        state.multiUrlQueue.splice(idx, 1);
        updateMultiBadgeAndUI();
      });
    });
  }

  function extractEarningsPlaylistId(raw) {
    const str = String(raw || '').trim();
    const m = str.match(/(?:\?|&)list=([0-9A-Za-z_-]{12,80})/);
    if (m) return m[1];
    if (/^(?:PL|UU|OL|FL|RD)[0-9A-Za-z_-]{10,78}$/.test(str)) return str;
    return '';
  }

  async function importPlaylistUrlsToEarningsQueue(rawPlaylistUrl) {
    const pid = extractEarningsPlaylistId(rawPlaylistUrl);
    if (!pid) return false;
    const btn = elements.addUrlBtn;
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳ Importing Playlist...</span>';
    }
    try {
      const plHeaders = window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('public')
        : { 'Content-Type': 'application/json' };
      const r = await fetch(`${API_BASE}/playlist-videos`, {
        method: 'POST',
        headers: plHeaders,
        body: JSON.stringify({ playlist_url: rawPlaylistUrl, max_results: MAX_MULTI_STREAMS - state.multiUrlQueue.length }),
      });
      const res = await r.json();
      if (!r.ok || !res.success || !Array.isArray(res.videos)) {
        throw new Error(res.detail || res.error || 'Could not load public playlist videos.');
      }
      for (const v of res.videos) {
        if (state.multiUrlQueue.length >= MAX_MULTI_STREAMS) break;
        const vidUrl = v.url || `https://www.youtube.com/watch?v=${v.id}`;
        if (!state.multiUrlQueue.includes(vidUrl)) state.multiUrlQueue.push(vidUrl);
      }
      elements.multiUrlInput.value = '';
      updateMultiBadgeAndUI();
      return true;
    } catch (err) {
      alert(`Playlist Import Error: ${err.message}`);
      return false;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  async function addCurrentUrl() {
    const rawVal = elements.multiUrlInput.value.trim();
    if (!rawVal) return;

    if (extractEarningsPlaylistId(rawVal)) {
      await importPlaylistUrlsToEarningsQueue(rawVal);
      return;
    }

    const items = rawVal.split(/[\r\n,\s]+/).map(u => u.trim()).filter(Boolean);
    let addedCount = 0;
    let duplicateCount = 0;

    for (const url of items) {
      if (state.multiUrlQueue.length >= MAX_MULTI_STREAMS) {
        break;
      }
      if (state.multiUrlQueue.includes(url)) {
        duplicateCount++;
        continue;
      }
      state.multiUrlQueue.push(url);
      addedCount++;
    }

    elements.multiUrlInput.value = '';
    elements.multiUrlInput.focus();
    updateMultiBadgeAndUI();

    if (addedCount === 0 && duplicateCount > 0) {
      alert('The entered stream URL is already in your batch list.');
    }
  }

  elements.addUrlBtn.addEventListener('click', addCurrentUrl);
  elements.multiUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addCurrentUrl();
  });

  elements.clearAllUrlsBtn.addEventListener('click', () => {
    if (confirm('Clear all added streams from this batch?')) {
      state.multiUrlQueue = [];
      updateMultiBadgeAndUI();
    }
  });

  window.refreshMultiBatchUI = () => {
    updateMultiBadgeAndUI();
    updateSingleEarningsCostBar();
  };
  updateMultiBadgeAndUI();
  updateSingleEarningsCostBar();

  elements.startMultiBtn.addEventListener('click', () => {
    if (state.multiUrlQueue.length === 0) return;
    const batch = state.multiUrlQueue.slice(0, MAX_MULTI_STREAMS);
    startEarningsWithDuplicateGuard(batch, `Custom URL Batch (${batch.length} Streams)`, { mode: 'batch' });
  });
}



// ── Safe Text Extractor Helper ──
function extractText(field) {
  if (!field) return "";
  if (typeof field === "string") return field.trim();
  if (typeof field === "object") {
    if (field.simpleText) return String(field.simpleText).trim();
    if (field.content) return String(field.content).trim();
    if (Array.isArray(field.runs)) {
      return field.runs.map(r => r.text || "").join("").trim();
    }
  }
  return "";
}

// ── High Performance Client-Side Parser ──
function parseClientSideJson(lines, vid) {
  const seenIds = new Set();
  const superchats = [];
  const memberships = [];
  const jewels = [];
  const uniqueDonors = new Set();

  let totalScInr = 0;
  let totalJewelsCount = 0;
  let totalJewelsInr = 0;
  let totalMemInr = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Fast check for Superchats & Super Stickers (skip ticker overlays)
    if (line.includes('purchaseAmountText') && !line.includes('addLiveChatTickerItemAction')) {
      try {
        const obj = JSON.parse(line);
        walkJson(obj, (item) => {
          if (item.purchaseAmountText) {
            const author = extractText(item.authorName) || "Unknown";
            const amtStr = extractText(item.purchaseAmountText) || "0";
            const msg = item.message ? extractText(item.message) : "[Super Sticker]";
            const ts = extractText(item.timestampText);
            const scId = item.id || `fp_sc:${author}:${amtStr}:${ts}:${msg}`;
            if (seenIds.has(scId)) return;
            seenIds.add(scId);

            const parsedAmt = parseAmountStr(amtStr);
            const rate = state.exchangeRates[parsedAmt.currency] || DEFAULT_CURRENCY_RATES[parsedAmt.currency] || 1.0;
            const amtInr = parsedAmt.amount * rate;

            superchats.push({
              author,
              amount: parsedAmt.amount,
              currency: parsedAmt.currency,
              amount_inr: amtInr,
              message: msg,
              streamId: vid,
              timestamp: ts
            });
            totalScInr += amtInr;
            uniqueDonors.add(author);
          }
        });
      } catch (e) {}
    }

    // Fast check for Memberships (New Joins & Milestones)
    if (line.includes('liveChatMembershipItemRenderer')) {
      try {
        const obj = JSON.parse(line);
        walkJson(obj, (item) => {
          if (item.headerSubtext || item.headerPrimaryText) {
            const mId = item.id;
            if (mId && seenIds.has(mId)) return;
            if (mId) seenIds.add(mId);

            const author = extractText(item.authorName) || "Unknown";
            const subText = extractText(item.headerSubtext);
            const priText = extractText(item.headerPrimaryText);

            let tier = "General Member";
            let type = "Member";
            let tenure = "";
            let price = 59;

            if (subText.toLowerCase().includes('welcome to')) {
              tier = subText.replace(/welcome to/i, '').replace(/!/g, '').trim();
              type = "New Join";
              state.discoveredTiers.add(tier);
            } else if (subText.toLowerCase().includes('upgraded')) {
              tier = subText.replace(/upgraded.*?to/i, '').replace(/!/g, '').trim();
              type = "Upgrade";
              state.discoveredTiers.add(tier);
              price = 299;
            } else if (subText) {
              // Milestone: subText contains the clean custom tier e.g. "Duggu’s world 🐥"
              tier = subText.trim();
              tenure = priText;
              type = "Milestone / Renewal";
              state.discoveredTiers.add(tier);
            } else if (priText) {
              tier = "General Member";
              tenure = priText;
              type = `Milestone (${priText})`;
            }

            price = state.tierPrices[tier] || price;
            memberships.push({
              author,
              type,
              tier,
              tenure,
              price,
              streamId: vid
            });
            totalMemInr += price;
            uniqueDonors.add(author);
          }
        });
      } catch (e) {}
    }

    // Fast check for Gifted Memberships Purchase
    if (line.includes('liveChatSponsorshipsGiftPurchaseAnnouncementRenderer')) {
      try {
        const obj = JSON.parse(line);
        walkJson(obj, (item) => {
          if (item.header && item.header.liveChatSponsorshipsHeaderRenderer) {
            const gId = item.id;
            if (gId && seenIds.has(gId)) return;
            if (gId) seenIds.add(gId);

            const h = item.header.liveChatSponsorshipsHeaderRenderer;
            const author = extractText(h.authorName) || "Unknown";
            const pri = extractText(h.primaryText);
            let count = 1;
            const m = pri.match(/\b(\d+)\b/);
            if (m) count = parseInt(m[1]);
            const estVal = count * 59;

            memberships.push({
              author,
              type: `Gifted (${count})`,
              tier: `${count} Memberships Gifted`,
              tenure: pri,
              price: estVal,
              streamId: vid
            });
            totalMemInr += estVal;
            uniqueDonors.add(author);
          }
        });
      } catch (e) {}
    }

    // Fast check for YouTube Jewels (legacy comboed & 2026 sent-gift formats)
    if (line.includes('giftMessageViewModel')) {
      try {
        const obj = JSON.parse(line);
        walkJson(obj, (item) => {
          if (!item.giftMessageViewModel && !(item.text && item.giftImage)) return;
          const vm = item.giftMessageViewModel || item;
          const content = extractText(vm.text);
          if (!content) return;
          let qty = 1, gname = '', jAmt = 0;
          const matchLegacy = content.match(/comboed x(\d+) (.+?) for (\d+) Jewels/);
          const matchSent = content.match(/(?:sent|gifted)\s+(?:x(\d+)\s+)?(.+?)(?:\s+for\s+(\d+)\s+Jewels)?$/i);
          if (matchLegacy) {
            qty = parseInt(matchLegacy[1]);
            gname = matchLegacy[2].trim();
            jAmt = parseInt(matchLegacy[3]);
          } else if (matchSent) {
            if (matchSent[1]) qty = parseInt(matchSent[1]);
            gname = matchSent[2].trim();
            if (matchSent[3]) jAmt = parseInt(matchSent[3]);
          } else {
            return;
          }
          const author = extractText(vm.authorName) || "Unknown";
          const jId = vm.id || `fp_jwl:${author}:${gname}:${qty}:${jAmt}:${i}`;
          if (seenIds.has(jId)) return;
          seenIds.add(jId);
          const inrVal = jAmt * getInrPerJewel();

          jewels.push({
            giftName: gname,
            author,
            quantity: qty,
            totalJewels: jAmt,
            inrValue: inrVal,
            streamId: vid
          });
          totalJewelsCount += jAmt;
          totalJewelsInr += inrVal;
          uniqueDonors.add(author);
        });
      } catch (e) {}
    }
  }

  const grossInr = totalScInr + totalJewelsInr + totalMemInr;
  return {
    superchats,
    memberships,
    jewels,
    unique_donors: Array.from(uniqueDonors),
    totals: {
      gross_inr: grossInr,
      superchat_inr: totalScInr,
      superchat_count: superchats.length,
      jewels_inr: totalJewelsInr,
      jewels_count: totalJewelsCount,
      memberships_inr: totalMemInr,
      memberships_count: memberships.length
    }
  };
}

function walkJson(obj, callback) {
  if (typeof obj !== 'object' || obj === null) return;
  if (obj.addLiveChatTickerItemAction || obj.addBannerToLiveChatCommand) return;
  callback(obj);
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) walkJson(obj[i], callback);
  } else {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) walkJson(obj[key], callback);
    }
  }
}

function parseAmountStr(text) {
  if (!text) return { amount: 0, currency: "INR" };

  let cleanText = text.replace(/\u00a0/g, ' ').trim();
  let detectedCurrency = "INR";
  let matchedSym = "";

  for (let i = 0; i < SYMBOL_MAP.length; i++) {
    const item = SYMBOL_MAP[i];
    if (cleanText.includes(item.s)) {
      detectedCurrency = item.c;
      matchedSym = item.s;
      break;
    }
  }
  if (matchedSym) {
    cleanText = cleanText.replace(matchedSym, ' ');
  }

  // Handle comma as decimal or thousand separator safely
  let clean = cleanText.replace(/[^0-9.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (clean.includes(',') && clean.includes('.')) {
    if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) {
      clean = clean.replace(/\./g, '').replace(/,/g, '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes(',') && !clean.includes('.')) {
    const parts = clean.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      clean = parts[0] + '.' + parts[1];
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (clean.includes('.') && !clean.includes(',')) {
    const parts = clean.split('.');
    const zeroDec = new Set(['JPY', 'KRW', 'IDR', 'VND', 'CLP', 'COP', 'HUF', 'TWD']);
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && zeroDec.has(detectedCurrency))) {
      clean = clean.replace(/\./g, '');
    }
  }

  const val = parseFloat(clean) || 0;
  return { amount: val, currency: detectedCurrency };
}

// ── Safe Helpers & Timestamp Utilities ──
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseTimestampToSeconds(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':').map(p => parseInt(p, 10));
  if (parts.some(isNaN)) return null;

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

function formatTimestampDisplay(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return '--:--';
  const parts = timeStr.trim().split(':');
  if (parts.length === 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  } else if (parts.length === 3) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:${parts[2].padStart(2, '0')}`;
  }
  return timeStr;
}

function getSuperchatTierClass(amountInr) {
  const val = parseFloat(amountInr) || 0;
  if (val < 100) return 'sc-tier-blue';
  if (val < 200) return 'sc-tier-cyan';
  if (val < 500) return 'sc-tier-green';
  if (val < 1000) return 'sc-tier-yellow';
  if (val < 2000) return 'sc-tier-orange';
  if (val < 5000) return 'sc-tier-magenta';
  return 'sc-tier-red';
}

// ── Granular Progress Simulation & Elapsed Timer Engine ──
let progressTimer = null;
let elapsedTimer = null;
let processingStartedAt = 0;

function formatElapsedTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `⏱ ${mins}:${String(secs).padStart(2, '0')}`;
}

function startElapsedTimer() {
  if (elapsedTimer) clearInterval(elapsedTimer);
  processingStartedAt = Date.now();
  if (elements.processingElapsedBadge) {
    elements.processingElapsedBadge.textContent = '⏱ 0:00';
    elements.processingElapsedBadge.style.display = 'inline-block';
  }
  elapsedTimer = setInterval(() => {
    if (elements.processingElapsedBadge && processingStartedAt > 0) {
      elements.processingElapsedBadge.textContent = formatElapsedTime(Date.now() - processingStartedAt);
    }
  }, 500);
}

function stopElapsedTimer() {
  if (elapsedTimer) {
    clearInterval(elapsedTimer);
    elapsedTimer = null;
  }
}

function startProgressSimulation(streamIdx, totalStreams, vid) {
  if (progressTimer) clearInterval(progressTimer);

  const startPct = Math.round((streamIdx / totalStreams) * 100);
  const targetPct = Math.round(((streamIdx + 0.94) / totalStreams) * 100);
  let currentPct = Math.max(startPct, 5);

  elements.progressBarFill.style.width = `${currentPct}%`;
  elements.progressPercent.textContent = `${currentPct}%`;

  const stages = [
    { p: startPct + (targetPct - startPct) * 0.22, text: `[${streamIdx + 1}/${totalStreams}] Resolving YouTube stream sockets & video metadata for ${vid}...` },
    { p: startPct + (targetPct - startPct) * 0.50, text: `[${streamIdx + 1}/${totalStreams}] Downloading live chat replay fragments (${Math.round(currentPct)}%)...` },
    { p: startPct + (targetPct - startPct) * 0.78, text: `[${streamIdx + 1}/${totalStreams}] Extracting Superchats, Super Stickers & Custom Tiers...` },
    { p: startPct + (targetPct - startPct) * 0.96, text: `[${streamIdx + 1}/${totalStreams}] Calculating gross and net creator take in INR...` }
  ];

  progressTimer = setInterval(() => {
    if (currentPct < targetPct) {
      const step = Math.max(1, (targetPct - currentPct) * 0.12);
      currentPct = Math.min(targetPct, currentPct + step);
      const rounded = Math.round(currentPct);

      elements.progressBarFill.style.width = `${rounded}%`;
      elements.progressPercent.textContent = `${rounded}%`;

      for (let s of stages) {
        if (currentPct <= s.p) {
          elements.statusTicker.textContent = s.text;
          break;
        }
      }
    }
  }, 260);
}

function stopProgressSimulation() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }
}

// ── 6. High-Performance Processing Engine (Safe Concurrency Pool & Live Streaming UI) ──
// ── 6. Main Stream Processing & Multi-Stream Worker Engine (Level A Metered + Pause/Resume) ──
const CONCURRENCY_LIMIT = 2;
const EARNINGS_PAUSE_CKPT_KEY = 'earnings_pause_v1';
let pauseEarningsRequested = false;
let currentEarningsCheckpoint = null;
let earningsCheckpointEpoch = 0;

function escapeHtmlForBanner(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function serializeAccumulator(acc) {
  return {
    streams: Array.isArray(acc?.streams) ? acc.streams : [],
    superchats: Array.isArray(acc?.superchats) ? acc.superchats : [],
    memberships: Array.isArray(acc?.memberships) ? acc.memberships : [],
    jewels: Array.isArray(acc?.jewels) ? acc.jewels : [],
    uniqueDonors: Array.from(acc?.uniqueDonors || []),
    uniqueChatters: Array.from(acc?.uniqueChatters || []),
  };
}

function hydrateAccumulator(saved) {
  return {
    streams: Array.isArray(saved?.streams) ? [...saved.streams] : [],
    superchats: Array.isArray(saved?.superchats) ? [...saved.superchats] : [],
    memberships: Array.isArray(saved?.memberships) ? [...saved.memberships] : [],
    jewels: Array.isArray(saved?.jewels) ? [...saved.jewels] : [],
    uniqueDonors: new Set(Array.isArray(saved?.uniqueDonors) ? saved.uniqueDonors : []),
    uniqueChatters: new Set(Array.isArray(saved?.uniqueChatters) ? saved.uniqueChatters : []),
  };
}

function updateEarningsLiveCreditBar(visible, noteText = '') {
  if (!elements.earningsLiveCreditBar) return;
  if (!visible) {
    elements.earningsLiveCreditBar.style.display = 'none';
    return;
  }
  elements.earningsLiveCreditBar.style.display = 'flex';
  const bal = window.TubeMetrixAuth?.getCreditsBalance
    ? window.TubeMetrixAuth.getCreditsBalance()
    : 0;
  if (elements.earningsLiveCreditPill) {
    elements.earningsLiveCreditPill.innerHTML = `💎 Credits Left: <strong>${bal} CR</strong>`;
    elements.earningsLiveCreditPill.classList.toggle('low', bal <= 1);
  }
  if (elements.earningsLiveMeterNote && noteText) {
    elements.earningsLiveMeterNote.textContent = noteText;
  }
  if (elements.pauseEarningsBatchBtn) {
    elements.pauseEarningsBatchBtn.disabled = Boolean(pauseEarningsRequested);
    elements.pauseEarningsBatchBtn.textContent = pauseEarningsRequested
      ? '⏳ Stopping safely...'
      : '⏸ Pause & Save';
  }
}

async function saveEarningsCheckpoint(ckpt) {
  earningsCheckpointEpoch++;
  currentEarningsCheckpoint = ckpt || null;
  if (!ckpt || !window.TubeMetrixAuth?.checkpoints) {
    renderEarningsPauseAndResumeBanners();
    return;
  }
  await window.TubeMetrixAuth.checkpoints.save(EARNINGS_PAUSE_CKPT_KEY, ckpt, { allowGuest: false });
  renderEarningsPauseAndResumeBanners();
}

function earningsBeforeUnloadHandler(e) {
  if (!state.processing) return;
  e.preventDefault();
  e.returnValue = 'Stream audit is still running. Completed streams are saved, closing now may interrupt active workers.';
  return e.returnValue;
}

function renderEarningsCloudBadge(status = 'idle', backupId = '', failedUrls = []) {
  if (!elements.resultsSection) return;
  let badge = document.getElementById('earningsCloudStatusBadge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'earningsCloudStatusBadge';
    badge.className = 'tm-cloud-status-host';
    elements.resultsSection.prepend(badge);
  }
  const hasCloud = Boolean(status && status !== 'idle');
  const hasFailed = Array.isArray(failedUrls) && failedUrls.length > 0;
  if (!hasCloud && !hasFailed) {
    badge.innerHTML = '';
    badge.style.display = 'none';
    return;
  }
  const labelMap = {
    saving: '☁️ Syncing 14-Day Cloud Backup (All Formats ZIP)...',
    completed: '☁️ Saved to 14-Day Cloud Backup (ZIP + Resume History)',
    paused: '☁️ Partial Progress Saved to 14-Day Cloud Backup',
    restored: '☁️ Restored from 14-Day Cloud Backup (0 Credits Used)',
  };
  badge.style.display = 'flex';
  badge.style.flexWrap = 'wrap';
  badge.style.gap = '10px';
  badge.style.alignItems = 'center';
  badge.style.marginBottom = '14px';
  badge.innerHTML = `
    ${hasCloud ? `<button type="button" class="tm-cloud-saved-pill" id="tmOpenEarningsCloudBtn" title="View or download all-formats ZIP backups">${escapeHtmlForBanner(labelMap[status] || labelMap.completed)}</button>` : ''}
    ${hasFailed ? `<button type="button" class="tm-cloud-saved-pill" id="tmRetryFailedEarningsBtn" style="border-color: rgba(245, 158, 11, 0.45); color: #fcd34d; background: rgba(245, 158, 11, 0.1);" title="Retry only failed URLs">⚠️ ${failedUrls.length} Failed URL(s) • ↻ Retry Failed</button>` : ''}
  `;
  const openBtn = document.getElementById('tmOpenEarningsCloudBtn');
  if (openBtn) {
    openBtn.addEventListener('click', () => window.TubeMetrixBackups?.openBackupsModal?.());
  }
  const retryBtn = document.getElementById('tmRetryFailedEarningsBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      const retryQueue = failedUrls.map((item) => item?.url).filter(Boolean);
      if (!retryQueue.length) return;
      startProcessing(retryQueue, `Retry Failed (${retryQueue.length} Streams)`, {
        mode: retryQueue.length > 1 ? 'batch' : 'single',
        skipDupCheck: true,
      });
    });
  }
}

async function startEarningsWithDuplicateGuard(urls, label = null, options = {}) {
  const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
  if (!list.length) return;
  if (!options?.skipDupCheck && window.TubeMetrixBackups?.isEligible?.()) {
    const vids = [...new Set(list.map((u) => extractVideoId(u) || String(u || '').trim()).filter(Boolean))];
    if (vids.length > 0) {
      try {
        const dup = await window.TubeMetrixBackups.findRecentDuplicates(vids, 'earnings');
        if (dup && dup.backup) {
          window.TubeMetrixBackups.promptDuplicateModal({
            backup: dup.backup,
            matchedIds: dup.matchedIds,
            onUseBackup: () => window.TubeMetrixBackups.triggerBackupAction(dup.backup, 'open'),
            onRefetchFresh: () => startProcessing(list, label, { ...options, skipDupCheck: true }),
          });
          return;
        }
      } catch (e) {
        console.warn('Duplicate check skipped:', e);
      }
    }
  }
  return startProcessing(list, label, options);
}

function hydrateEarningsStateFromPayload(payload) {
  if (!payload || !payload.accumulator) return null;
  if (payload.tierPrices && typeof payload.tierPrices === 'object') {
    Object.assign(state.tierPrices, payload.tierPrices);
  }
  if (Array.isArray(payload.discoveredTiers)) {
    payload.discoveredTiers.forEach((t) => state.discoveredTiers.add(t));
  }
  if (payload.metrics) {
    state.metrics = { ...payload.metrics };
    updateMetricsDisplay();
  }
  const hydrated = hydrateAccumulator(payload.accumulator);
  state.results = hydrated;
  if (hydrated.streams.length > 0) {
    renderAllResults(hydrated);
    renderTiersBar();
  }
  if (elements.resultsSection) {
    elements.resultsSection.style.display = 'block';
  }
  return hydrated;
}

window.__tmRestoreCloudBackup = async function tmRestoreEarningsCloudBackup({ action, backup, payload }) {
  if (!payload) return;
  if (action === 'open') {
    await clearEarningsCheckpoint();
    hydrateEarningsStateFromPayload(payload);
    renderEarningsCloudBadge('restored', backup?.id || '');
    elements.resultsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (action === 'resume') {
    hydrateEarningsStateFromPayload(payload);
    currentEarningsCheckpoint = payload;
    await saveEarningsCheckpoint(payload);
    const bal = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;
    if (bal >= 1 && Array.isArray(payload.remainingUrls) && payload.remainingUrls.length > 0) {
      await startProcessing(payload.remainingUrls, payload.label || backup?.title || 'Resumed Audit', {
        mode: payload.mode || 'batch',
        isResume: true,
        initialAccumulator: payload.accumulator,
        completedBeforeUrls: payload.completedUrls || [],
        totalPlannedCount: payload.totalPlanned,
        initialMetrics: payload.metrics,
        cloudBackupId: backup?.id || payload.cloudBackupId || '',
        failedUrls: payload.failedUrls || [],
      });
    } else {
      renderEarningsCloudBadge('paused', backup?.id || '', payload.failedUrls || []);
      renderEarningsPauseAndResumeBanners();
      elements.resultsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (bal < 1) {
        window.TubeMetrixAuth?.openCreditsModal?.(
          `Recovered your ${payload.completedUrls?.length || 0}/${payload.totalPlanned || 0} audit from Cloud Backup! Buy Credits to resume the remaining ${payload.remainingUrls?.length || 0} stream(s).`,
          { neededCredits: payload.remainingUrls?.length || 1 }
        );
      }
    }
  }
};

async function clearEarningsCheckpoint() {
  earningsCheckpointEpoch++;
  currentEarningsCheckpoint = null;
  if (window.TubeMetrixAuth?.checkpoints) {
    await window.TubeMetrixAuth.checkpoints.clear(EARNINGS_PAUSE_CKPT_KEY);
  }
  renderEarningsPauseAndResumeBanners();
}

async function restoreSavedEarningsCheckpoint() {
  if (!window.TubeMetrixAuth?.checkpoints) return;
  if (await window.TubeMetrixBackups?.consumePendingRestoreIfReady?.(['earnings'])) {
    return;
  }
  const startEpoch = earningsCheckpointEpoch;
  const saved = await window.TubeMetrixAuth.checkpoints.load(EARNINGS_PAUSE_CKPT_KEY);
  if (startEpoch !== earningsCheckpointEpoch || state.processing) {
    return;
  }
  if (saved && Array.isArray(saved.remainingUrls) && saved.remainingUrls.length > 0) {
    currentEarningsCheckpoint = saved;
    if (!state.results && saved.accumulator) {
      hydrateEarningsStateFromPayload(saved);
    }
    renderEarningsPauseAndResumeBanners();
    return;
  }

  // Fallback cross-device cloud check when local IndexedDB has no pending pause
  if (!saved && window.TubeMetrixBackups?.isEligible?.()) {
    try {
      const list = await window.TubeMetrixBackups.listBackups();
      const cloudPending = (list?.backups || []).find(
        (b) => b.toolKind === 'earnings' && (b.status === 'in_progress' || b.status === 'paused') && b.hasResume
      );
      if (cloudPending && startEpoch === earningsCheckpointEpoch && !state.processing) {
        const remotePayload = await window.TubeMetrixBackups.fetchResumePayload(cloudPending.id);
        if (remotePayload && Array.isArray(remotePayload.remainingUrls) && remotePayload.remainingUrls.length > 0 && startEpoch === earningsCheckpointEpoch && !state.processing) {
          currentEarningsCheckpoint = { ...remotePayload, cloudBackupId: cloudPending.id };
          if (!state.results && remotePayload.accumulator) {
            hydrateEarningsStateFromPayload(remotePayload);
          }
          renderEarningsCloudBadge('paused', cloudPending.id, remotePayload.failedUrls || []);
          renderEarningsPauseAndResumeBanners();
          return;
        }
      }
    } catch (e) {
      console.warn('Cloud earnings resume check failed:', e);
    }
  }

  currentEarningsCheckpoint = null;
  renderEarningsPauseAndResumeBanners();
}

function renderEarningsPauseAndResumeBanners() {
  const ckpt = currentEarningsCheckpoint;
  const remCount = Array.isArray(ckpt?.remainingUrls) ? ckpt.remainingUrls.length : 0;
  if (!ckpt || remCount === 0) {
    if (elements.earningsResumeBanner) elements.earningsResumeBanner.style.display = 'none';
    if (elements.earningsLimitBanner) elements.earningsLimitBanner.style.display = 'none';
    return;
  }

  const isLoggedIn = window.TubeMetrixAuth?.isLoggedIn ? window.TubeMetrixAuth.isLoggedIn() : false;
  const bal = window.TubeMetrixAuth?.getCreditsBalance ? window.TubeMetrixAuth.getCreditsBalance() : 0;
  const doneCount = Array.isArray(ckpt.completedUrls) ? ckpt.completedUrls.length : 0;
  const totalPlanned = ckpt.totalPlanned || (doneCount + remCount);
  const reasonLabel = ckpt.pauseReason === 'manual' ? 'Manually Paused' : 'Out of Credits';

  const headline = `⏸ ${reasonLabel} after Stream #${doneCount} of ${totalPlanned}`;
  const subtext = `${doneCount} stream(s) already audited & saved below. ${remCount} remaining stream(s) will resume from Stream #${doneCount + 1} without re-charging completed streams.`;

  let primaryLabel = '';
  if (!isLoggedIn) {
    primaryLabel = '🔑 Sign In & Add Credits to Resume';
  } else if (bal < 1) {
    primaryLabel = '💎 Buy Credits to Resume';
  } else {
    primaryLabel = `▶ Resume from Stream #${doneCount + 1} (${remCount} left • ${bal} CR available)`;
  }

  const html = `
    <div class="tm-limit-banner-inner">
      <div class="tm-limit-info">
        <div class="tm-limit-headline">${escapeHtmlForBanner(headline)}</div>
        <div class="tm-limit-sub">${escapeHtmlForBanner(subtext)}</div>
        <div class="tm-limit-meta">
          <span>💎 Balance: <strong>${bal} CR</strong></span>
          <span>✅ Completed: <strong>${doneCount}/${totalPlanned}</strong></span>
          <span>⏳ Remaining: <strong>${remCount}</strong></span>
        </div>
      </div>
        <div class="tm-limit-actions">
          <button type="button" class="btn-resume-primary" data-tm-earn-action="resume">${escapeHtmlForBanner(primaryLabel)}</button>
          ${bal >= 1 && bal < remCount ? '<button type="button" class="btn-resume-secondary" data-tm-earn-action="buy">💎 Buy More Credits</button>' : ''}
          <button type="button" class="btn-resume-dismiss" data-tm-earn-action="dismiss" title="Discard saved task">✕ Dismiss</button>
        </div>
    </div>
  `;

  [elements.earningsLimitBanner, elements.earningsResumeBanner].forEach((bannerEl, idx) => {
    if (!bannerEl) return;
    const showHere = idx === 0
      ? Boolean(elements.resultsSection && elements.resultsSection.style.display !== 'none')
      : Boolean(!elements.resultsSection || elements.resultsSection.style.display === 'none');
    if (!showHere) {
      bannerEl.style.display = 'none';
      return;
    }
    bannerEl.innerHTML = html;
    bannerEl.style.display = 'block';
    bannerEl.querySelectorAll('[data-tm-earn-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const act = btn.getAttribute('data-tm-earn-action');
        if (act === 'resume') await handleResumeEarningsCheckpoint();
        else if (act === 'buy') window.TubeMetrixAuth?.openCreditsModal?.();
        else if (act === 'dismiss') await clearEarningsCheckpoint();
      });
    });
  });
}

async function handleResumeEarningsCheckpoint() {
  const ckpt = currentEarningsCheckpoint;
  if (!ckpt || !Array.isArray(ckpt.remainingUrls) || ckpt.remainingUrls.length === 0) return;

  if (window.TubeMetrixAuth?.whenReady) {
    await window.TubeMetrixAuth.whenReady();
  }
  if (!window.TubeMetrixAuth?.isLoggedIn()) {
    window.TubeMetrixAuth?.openAuthModal?.('Sign in with Google to resume your saved audit.');
    return;
  }
  const bal = window.TubeMetrixAuth.getCreditsBalance();
  if (bal < 1) {
    window.TubeMetrixAuth?.openCreditsModal?.(
      `Your paused audit has ${ckpt.remainingUrls.length} remaining stream(s). Top up Credits below to continue cleanly from Stream #${(ckpt.completedUrls?.length || 0) + 1}!`
    );
    return;
  }

  await startProcessing(ckpt.remainingUrls, ckpt.label || 'Resumed Audit', {
    mode: ckpt.mode || 'batch',
    isResume: true,
    initialAccumulator: ckpt.accumulator,
    completedBeforeUrls: ckpt.completedUrls || [],
    totalPlannedCount: ckpt.totalPlanned,
    initialMetrics: ckpt.metrics,
    cloudBackupId: ckpt.cloudBackupId || '',
    failedUrls: ckpt.failedUrls || [],
  });
}

async function startProcessing(urls, label = null, options = {}) {
  const mode = options?.mode || 'single';
  const isResume = Boolean(options?.isResume);
  const isCreditMeteredBatch = (mode === 'batch' || mode === 'channel');

  // Server-Verified Auth, Weekly Single Quota & Credits Gatekeeper (Check-only upfront; deducts per confirmed stream)
  if (window.TubeMetrixAuth) {
    if (typeof window.TubeMetrixAuth.authorizeRun === 'function') {
      const preflightOk = await window.TubeMetrixAuth.authorizeRun(1, { mode, credits: 1, checkOnly: true });
      if (!preflightOk) {
        return;
      }
    } else if (typeof window.TubeMetrixAuth.checkQuota === 'function') {
      if (!window.TubeMetrixAuth.checkQuota(1, { mode })) {
        return;
      }
    }
  }

  const completedBeforeUrls = Array.isArray(options?.completedBeforeUrls) ? [...options.completedBeforeUrls] : [];
  const completedBeforeCount = completedBeforeUrls.length;
  const totalPlanned = Math.max(completedBeforeCount + urls.length, Number(options?.totalPlannedCount || urls.length));
  const firstVidId = urls[0] ? (extractVideoId(urls[0]) || 'Audit') : 'Audit';
  const runTitle = label || (totalPlanned > 1 ? `Batch (${totalPlanned} Streams)` : `Stream [${firstVidId}]`);
  const runBackupId = options?.cloudBackupId || `earn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const allPlannedStreamKeys = [...new Set([...completedBeforeUrls, ...urls].map((u) => extractVideoId(u) || String(u || '').trim()).filter(Boolean))];
  const failedUrls = Array.isArray(options?.failedUrls) ? [...options.failedUrls] : [];

  // 1. Session Reset vs Resume Hydration
  if (!isResume) {
    state.discoveredTiers.clear();
    state.results = null;
    renderEarningsCloudBadge('idle', '', []);
  }
  if (elements.streamsTableBody) elements.streamsTableBody.innerHTML = '';
  if (elements.superchatTableBody) elements.superchatTableBody.innerHTML = '';
  if (elements.membershipsTableBody) elements.membershipsTableBody.innerHTML = '';
  if (elements.jewelsTableBody) elements.jewelsTableBody.innerHTML = '';
  if (elements.tiersBar) elements.tiersBar.style.display = 'none';
  if (elements.earningsLimitBanner) elements.earningsLimitBanner.style.display = 'none';
  if (elements.earningsResumeBanner) elements.earningsResumeBanner.style.display = 'none';

  pauseEarningsRequested = false;
  state.processing = true;
  window.addEventListener('beforeunload', earningsBeforeUnloadHandler);
  elements.processingCard.classList.remove('is-paused');
  elements.processingCard.style.display = 'block';
  elements.resultsSection.style.display = 'none';
  elements.processingCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  startElapsedTimer();

  state.metrics = isResume && options?.initialMetrics
    ? { ...options.initialMetrics, total: totalPlanned }
    : {
        total: totalPlanned,
        success: 0,
        failed: 0,
        noChat: 0,
        membersOnly: 0
      };
  updateMetricsDisplay();

  const streamObjs = options?.streamObjects || urls.map((u, i) => ({ url: u, id: extractVideoId(u) || `vid_${i+1}` }));
  initStreamAuditSystem(streamObjs, totalPlanned);

  const numWorkers = Math.min(CONCURRENCY_LIMIT, urls.length);
  const startPct = Math.round((completedBeforeCount / totalPlanned) * 100);
  elements.statusTitle.textContent = totalPlanned > 1 ? `Auditing Streams: ${completedBeforeCount} of ${totalPlanned} Checked (${startPct}%)` : (label || 'Analyzing Stream...');
  elements.progressBarFill.style.width = `${Math.max(3, startPct)}%`;
  elements.progressPercent.textContent = `${startPct}%`;
  elements.statusTicker.textContent = totalPlanned > 1 ? `Initializing ${numWorkers} parallel workers... (${completedBeforeCount}/${totalPlanned} checked)` : 'Connecting to YouTube streaming sockets...';

  if (isCreditMeteredBatch) {
    const liveBal = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;
    const preflightNote = liveBal < urls.length
      ? `Partial balance (${liveBal} CR for ${urls.length} streams) — auto-pauses cleanly at 0 CR`
      : `Stream-by-stream metering (${completedBeforeCount}/${totalPlanned} done)`;
    updateEarningsLiveCreditBar(true, preflightNote);
  } else {
    updateEarningsLiveCreditBar(false);
  }

  const resultsAccumulator = isResume && options?.initialAccumulator
    ? hydrateAccumulator(options.initialAccumulator)
    : {
        streams: [],
        superchats: [],
        memberships: [],
        jewels: [],
        uniqueDonors: new Set(),
        uniqueChatters: new Set()
      };

  // Shared state + atomic task dispatch & post-success quota claim mutex across concurrent workers
  let nextTaskIndex = 0;
  let completedThisRun = 0;
  let hasShownFirstResult = resultsAccumulator.streams.length > 0;
  let taskDispatchLock = Promise.resolve();
  let deductionLock = Promise.resolve();
  let inFlightClaims = 0;
  let stopDispatching = false;
  let stopReason = '';
  const activeWorkerUrls = new Set();
  const completedUrlsInOrder = [...completedBeforeUrls];
  const exhaustedUrls = [];

  function acquireNextAuthorizedTask() {
    const run = async () => {
      if (stopDispatching || pauseEarningsRequested) {
        if (pauseEarningsRequested && !stopReason) stopReason = 'manual';
        stopDispatching = true;
        return null;
      }
      if (nextTaskIndex >= urls.length) {
        return null;
      }
      if (isCreditMeteredBatch && window.TubeMetrixAuth) {
        const liveBal = Number(window.TubeMetrixAuth.getCreditsBalance?.() ?? 0);
        if (liveBal - inFlightClaims < 1) {
          if (inFlightClaims > 0) {
            return { wait: true };
          }
          stopDispatching = true;
          stopReason = 'credits_exhausted';
          return null;
        }
      } else if (!isCreditMeteredBatch && window.TubeMetrixAuth) {
        const rem = Number(window.TubeMetrixAuth.getRemainingStreams?.() ?? 0);
        if (rem - inFlightClaims < 1) {
          if (inFlightClaims > 0) {
            return { wait: true };
          }
          stopDispatching = true;
          stopReason = 'credits_exhausted';
          return null;
        }
      }
      const idx = nextTaskIndex;
      inFlightClaims++;
      nextTaskIndex = idx + 1;
      activeWorkerUrls.add(urls[idx]);
      return { idx, url: urls[idx] };
    };
    const chained = taskDispatchLock.then(run, run);
    taskDispatchLock = chained.catch(() => {});
    return chained;
  }

  function claimConfirmedAuditQuota() {
    const run = async () => {
      if (!window.TubeMetrixAuth || typeof window.TubeMetrixAuth.authorizeRun !== 'function') {
        return true;
      }
      const ok = await window.TubeMetrixAuth.authorizeRun(1, {
        mode,
        credits: 1,
        silent: true,
      });
      if (isCreditMeteredBatch) {
        updateEarningsLiveCreditBar(true, `Charged 1 CR for confirmed stream (${resultsAccumulator.streams.length + (ok ? 1 : 0)}/${totalPlanned})`);
      }
      return Boolean(ok);
    };
    const chained = deductionLock.then(run, run);
    deductionLock = chained.catch(() => {});
    return chained;
  }

  async function processSingleUrl(url, taskIdx, workerId) {
    const vid = extractVideoId(url) || `VID_${completedBeforeCount + taskIdx + 1}`;
    const overallCompletedSoFar = completedBeforeCount + completedThisRun;
    let claimReleased = false;
    let skipCompletedPush = false;

    if (totalPlanned === 1) {
      startProgressSimulation(0, 1, vid);
    } else {
      elements.statusTicker.textContent = `[Safe Worker ${workerId}] Fetching live chat for ${vid}... (${overallCompletedSoFar}/${totalPlanned} completed)`;
    }

    try {
      let resp;
      let resData = null;
      for (let attempt = 0; attempt <= 1; attempt++) {
        try {
          if (window.TubeMetrixAuth && !window.TubeMetrixAuth.getRenderToken?.()) {
            await window.TubeMetrixAuth.authorizeRun?.(1, { mode, credits: 1, checkOnly: true, silent: true });
          }
          const earnHeaders = window.TubeMetrixAuth?.getRenderHeaders
            ? await window.TubeMetrixAuth.getRenderHeaders('extract')
            : { 'Content-Type': 'application/json' };
          resp = await fetch(`${API_BASE}/analyze-stream`, {
            method: 'POST',
            headers: earnHeaders,
            body: JSON.stringify({ url: url }),
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(85000) : undefined
          });
          if (!resp.ok && attempt === 0 && [429, 502, 503, 504].includes(resp.status) && !state.pauseRequested) {
            await new Promise(r => setTimeout(r, 1200));
            continue;
          }
          resData = await resp.json();
          break;
        } catch (fetchErr) {
          if (attempt === 0 && !state.pauseRequested) {
            await new Promise(r => setTimeout(r, 1200));
            continue;
          }
          throw fetchErr;
        }
      }

      if (resData.success && resData.data) {
        const claimed = await claimConfirmedAuditQuota();
        if (!claimReleased) {
          inFlightClaims = Math.max(0, inFlightClaims - 1);
          claimReleased = true;
        }
        if (!claimed) {
          stopDispatching = true;
          stopReason = 'credits_exhausted';
          exhaustedUrls.push(url);
          skipCompletedPush = true;
          return;
        }
        state.metrics.success++;
        const p = resData.data;

        if (p.custom_tiers) {
          p.custom_tiers.forEach(t => state.discoveredTiers.add(t));
        }

        resultsAccumulator.streams.push({
          vid: p.stream_id,
          title: resData.title || `Live Stream [${p.stream_id}]`,
          date: p.upload_date || resData.upload_date || 'N/A',
          superchatsInr: p.totals.superchat_inr,
          jewelsInr: p.totals.jewels_inr,
          jewelsCount: p.totals.jewels_count,
          membershipsInr: p.totals.memberships_inr,
          grossInr: p.totals.gross_inr,
          scCount: p.totals.superchat_count
        });

        recordStreamAuditItem({
          vid: p.stream_id || vid,
          url,
          title: resData.title || `Live Stream [${vid}]`,
          date: p.upload_date || resData.upload_date || '',
          status: 'processed',
          info: `Gross: ₹${Math.round(p.totals.gross_inr || 0).toLocaleString()} (${p.totals.superchat_count || 0} Superchats, ${p.totals.memberships_count || 0} Memberships)`
        });

        resultsAccumulator.superchats.push(...p.superchats.map(s => ({
          author: s.author,
          amount: s.amount,
          currency: s.currency,
          amount_inr: s.amount_inr,
          message: s.message,
          streamId: s.stream_id,
          timestamp: s.time
        })));

        resultsAccumulator.memberships.push(...p.memberships.map(m => ({
          author: m.author,
          type: m.type,
          tier: m.tier,
          tenure: m.tenure || '',
          price: state.tierPrices[m.tier] || m.price_inr,
          streamId: m.stream_id
        })));

        resultsAccumulator.jewels.push(...p.jewels.map(j => ({
          giftName: j.gift_name,
          author: j.author,
          quantity: j.quantity,
          totalJewels: j.jewels,
          inrValue: j.inr_value,
          streamId: j.stream_id
        })));

        p.unique_donors.forEach(d => resultsAccumulator.uniqueDonors.add(d));

        // ── LIVE PROGRESSIVE STREAMING UI (Real-time dynamic updates) ──
        state.results = resultsAccumulator;
        renderAllResults(resultsAccumulator);
        renderTiersBar();

        if (!hasShownFirstResult) {
          hasShownFirstResult = true;
          elements.resultsSection.style.display = 'block';
        }
      } else if (resData.error === "MEMBERS_ONLY" || resData.is_members_only || resData.error === "PRIVATE_STREAM" || resData.is_private) {
        state.metrics.membersOnly++;
        const isPvt = resData.error === "PRIVATE_STREAM" || resData.is_private;
        const kindLabel = isPvt ? "Private Stream" : "Members-Only Stream";
        elements.statusTicker.textContent = `[${kindLabel.toUpperCase()}] ${resData.message || (resData.title || vid)}`;
        recordStreamAuditItem({
          vid,
          url,
          title: resData.title || `Live Stream [${vid}]`,
          status: isPvt ? 'private' : 'members_only',
          reason: resData.message || (isPvt ? 'Private restricted stream' : 'Channel membership required (level locked)')
        });
      } else if (resData.error === "NO_CHAT_AVAILABLE") {
        state.metrics.noChat++;
        elements.statusTicker.textContent = `[NO CHAT] Live chat replay was disabled for: ${resData.title || vid}`;
        recordStreamAuditItem({
          vid,
          url,
          title: resData.title || `Live Stream [${vid}]`,
          status: 'no_chat',
          reason: 'Live chat replay was disabled by streamer'
        });
      } else {
        state.metrics.failed++;
        failedUrls.push({ url, reason: resData.message || 'Stream unavailable' });
        elements.statusTicker.textContent = `[FAILED] ${resData.message || 'Stream unavailable'}`;
        recordStreamAuditItem({
          vid,
          url,
          title: resData.title || `Live Stream [${vid}]`,
          status: 'failed',
          reason: resData.message || 'Stream unavailable or restricted'
        });
      }
    } catch (netErr) {
      state.metrics.failed++;
      failedUrls.push({ url, reason: netErr?.message || 'Network error' });
      elements.statusTicker.textContent = `[ERROR] Network error for ${vid}`;
      recordStreamAuditItem({
        vid,
        url,
        title: `Live Stream [${vid}]`,
        status: 'failed',
        reason: netErr?.message ? `Network error: ${netErr.message}` : 'Network timeout / server busy'
      });
    } finally {
      if (!claimReleased) {
        inFlightClaims = Math.max(0, inFlightClaims - 1);
        claimReleased = true;
      }
      activeWorkerUrls.delete(url);
      if (!skipCompletedPush) {
        completedUrlsInOrder.push(url);
        completedThisRun++;
        updateMetricsDisplay();
      }

      if (totalPlanned > 1 && !skipCompletedPush) {
        const totalDoneNow = completedBeforeCount + completedThisRun;
        const stepPct = Math.round((totalDoneNow / totalPlanned) * 100);
        elements.progressBarFill.style.width = `${stepPct}%`;
        elements.progressPercent.textContent = `${stepPct}%`;
        elements.statusTitle.textContent = `Auditing Streams: ${totalDoneNow} of ${totalPlanned} Checked (${stepPct}%)`;
        const currentGross = resultsAccumulator.streams.reduce((acc, s) => acc + (s.grossInr || 0), 0);
        elements.statusTicker.textContent = `[Safe Worker ${workerId}] Audited ${totalDoneNow}/${totalPlanned} streams (${stepPct}%) — Current Gross: ${formatCurrency(currentGross)}`;
      }

      // Incremental power-cut/crash protection checkpoint after every completed stream
      const remNow = [...exhaustedUrls, ...Array.from(activeWorkerUrls), ...urls.slice(nextTaskIndex)];
      if (remNow.length > 0 && (isCreditMeteredBatch || window.TubeMetrixBackups?.isEligible?.())) {
        const incrementalCkpt = {
          mode,
          label: runTitle,
          cloudBackupId: runBackupId,
          completedUrls: [...completedUrlsInOrder],
          remainingUrls: remNow,
          failedUrls: [...failedUrls],
          totalPlanned,
          metrics: { ...state.metrics },
          accumulator: serializeAccumulator(resultsAccumulator),
          discoveredTiers: Array.from(state.discoveredTiers),
          tierPrices: { ...state.tierPrices },
          pauseReason: stopReason || 'interrupted',
        };
        if (isCreditMeteredBatch && window.TubeMetrixAuth?.checkpoints) {
          window.TubeMetrixAuth.checkpoints.save(EARNINGS_PAUSE_CKPT_KEY, incrementalCkpt, { allowGuest: false });
        }
        if (window.TubeMetrixBackups?.isEligible?.()) {
          window.TubeMetrixBackups.queueBackupSave({
            id: runBackupId,
            toolKind: 'earnings',
            mode,
            title: runTitle,
            status: 'in_progress',
            completedCount: completedUrlsInOrder.length,
            totalCount: totalPlanned,
            itemsCount: resultsAccumulator.superchats.length + resultsAccumulator.memberships.length + resultsAccumulator.jewels.length,
            streamKeys: allPlannedStreamKeys,
            resumePayload: incrementalCkpt,
          });
        }
      }
    }
  }

  // Launch Worker Pool with serialized credit mutex & human traffic jitter
  const workerPromises = [];
  for (let w = 0; w < numWorkers; w++) {
    const workerId = w + 1;
    const workerPromise = (async () => {
      if (w > 0) {
        await new Promise(r => setTimeout(r, w * 350));
      }
      while (true) {
        const task = await acquireNextAuthorizedTask();
        if (!task) break;
        if (task.wait) {
          await new Promise(r => setTimeout(r, 250));
          continue;
        }
        await processSingleUrl(task.url, task.idx, workerId);
      }
    })();
    workerPromises.push(workerPromise);
  }

  // Wait for all active workers to finish
  await Promise.all(workerPromises);

  stopProgressSimulation();
  state.processing = false;
  window.removeEventListener('beforeunload', earningsBeforeUnloadHandler);
  state.results = resultsAccumulator;
  updateEarningsLiveCreditBar(false);

  const remainingUrls = stopReason ? [...exhaustedUrls, ...urls.slice(nextTaskIndex)] : [];
  const completedUrlsTotal = [...completedUrlsInOrder];

  if (remainingUrls.length > 0) {
    if (completedUrlsTotal.length === 0) {
      await clearEarningsCheckpoint();
      elements.processingCard.style.display = 'none';
      window.TubeMetrixAuth?.openCreditsModal?.(
        'Insufficient Credits to audit the first queued stream. Buy Credits to run.'
      );
      return;
    }

    const pausePct = Math.round((completedUrlsTotal.length / totalPlanned) * 100);
    elements.processingCard.classList.add('is-paused');
    elements.progressBarFill.style.width = `${pausePct}%`;
    elements.progressPercent.textContent = `${pausePct}%`;
    elements.statusTitle.textContent = stopReason === 'manual'
      ? `⏸ Paused: ${completedUrlsTotal.length} of ${totalPlanned} Streams Checked`
      : `⏸ Out of Credits: Stopped at ${completedUrlsTotal.length} of ${totalPlanned} Streams`;
    elements.statusTicker.textContent = `${remainingUrls.length} stream(s) saved safely. Buy Credits & click Resume anytime.`;

    const pausedPayload = {
      mode,
      label: runTitle,
      cloudBackupId: runBackupId,
      completedUrls: completedUrlsTotal,
      remainingUrls,
      failedUrls: [...failedUrls],
      totalPlanned,
      metrics: { ...state.metrics },
      accumulator: serializeAccumulator(resultsAccumulator),
      discoveredTiers: Array.from(state.discoveredTiers),
      tierPrices: { ...state.tierPrices },
      pauseReason: stopReason || 'credits_exhausted',
    };
    await saveEarningsCheckpoint(pausedPayload);

    if (state.metrics.success > 0) {
      renderAllResults(resultsAccumulator);
      renderTiersBar();
    }
    stopElapsedTimer();
    elements.resultsSection.style.display = 'block';
    renderEarningsPauseAndResumeBanners();
    renderEarningsCloudBadge('idle', runBackupId, failedUrls);

    if (!hasShownFirstResult) {
      elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const remBalAfterPause = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;
    if (stopReason === 'credits_exhausted' && remBalAfterPause === 0) {
      window.TubeMetrixAuth?.openCreditsModal?.(
        `Credits finished (${completedUrlsTotal.length} of ${totalPlanned} streams completed, ${remainingUrls.length} left). Your progress is safely saved — recharge Credits below and click Resume Remaining!`,
        { neededCredits: remainingUrls.length }
      );
    }

    if (window.TubeMetrixBackups?.isEligible?.()) {
      renderEarningsCloudBadge('saving', runBackupId, failedUrls);
      const pauseBundle = state.metrics.success > 0
        ? buildEarningsBundleFiles(resultsAccumulator, runTitle)
        : null;
      window.TubeMetrixBackups.queueBackupSave({
        id: runBackupId,
        toolKind: 'earnings',
        mode,
        title: runTitle,
        status: 'paused',
        completedCount: completedUrlsTotal.length,
        totalCount: totalPlanned,
        itemsCount: resultsAccumulator.superchats.length + resultsAccumulator.memberships.length + resultsAccumulator.jewels.length,
        streamKeys: allPlannedStreamKeys,
        resumePayload: pausedPayload,
        bundleFiles: pauseBundle,
      });
      await window.TubeMetrixBackups.flushBackupSave(runBackupId);
      renderEarningsCloudBadge('paused', runBackupId, failedUrls);
    }
    return;
  }

  // 100% Finalize
  stopElapsedTimer();
  await clearEarningsCheckpoint();
  elements.progressBarFill.style.width = '100%';
  elements.progressPercent.textContent = '100%';

  if (state.metrics.success > 0) {
    elements.statusTicker.textContent = `Audit Complete! Successfully parsed ${state.metrics.success} stream(s) via ${numWorkers} Safe Worker${numWorkers === 1 ? '' : 's'}.`;
    elements.statusTitle.textContent = `Audit Finished: ${state.metrics.success} of ${totalPlanned} Streams Completed (100%)`;
    renderAllResults(resultsAccumulator);
    renderTiersBar();
    elements.resultsSection.style.display = 'block';
    renderEarningsCloudBadge('idle', runBackupId, failedUrls);
    if (!hasShownFirstResult) {
      elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (window.TubeMetrixBackups?.isEligible?.()) {
      renderEarningsCloudBadge('saving', runBackupId, failedUrls);
      window.TubeMetrixBackups.queueBackupSave({
        id: runBackupId,
        toolKind: 'earnings',
        mode,
        title: runTitle,
        status: 'completed',
        completedCount: completedUrlsTotal.length,
        totalCount: totalPlanned,
        itemsCount: resultsAccumulator.superchats.length + resultsAccumulator.memberships.length + resultsAccumulator.jewels.length,
        streamKeys: allPlannedStreamKeys,
        resumePayload: null,
        bundleFiles: buildEarningsBundleFiles(resultsAccumulator, runTitle),
      });
      await window.TubeMetrixBackups.flushBackupSave(runBackupId);
      renderEarningsCloudBadge('completed', runBackupId, failedUrls);
    }
  } else {
    elements.statusTitle.textContent = 'Audit Result: No Live Chat Available';
    elements.statusTicker.innerHTML = `⚠️ YouTube live chat could not be retrieved from this stream URL because chat replay was disabled or restricted by YouTube. Please verify that the stream was live and chat replay is enabled on YouTube.`;
    if (failedUrls.length > 0) {
      elements.resultsSection.style.display = 'block';
      renderEarningsCloudBadge('idle', runBackupId, failedUrls);
    }
  }
  if (mode === 'single') {
    setTimeout(() => window.TubeMetrixAuth?.maybePromptGuestUpgrade?.(), 650);
  }
}

function updateMetricsDisplay() {
  if (elements.countTotal) elements.countTotal.textContent = state.metrics.total;
  if (elements.countSuccess) elements.countSuccess.textContent = state.metrics.success;
  if (elements.countFailed) elements.countFailed.textContent = state.metrics.failed;
  if (elements.countNoChat) elements.countNoChat.textContent = state.metrics.noChat;
  if (elements.countMembersOnly) elements.countMembersOnly.textContent = state.metrics.membersOnly || 0;
}

function extractVideoId(url) {
  const m = url.match(/(?:v=|\/|be\/|shorts\/|live\/)([0-9A-Za-z_-]{11})/);
  return m ? m[1] : null;
}

// ── Render Tiers Bar & Interactive Price Editor ──
function renderTiersBar() {
  if (state.discoveredTiers.size === 0) {
    elements.tiersBar.style.display = 'none';
    return;
  }

  elements.tiersBar.style.display = 'block';
  elements.tiersList.innerHTML = Array.from(state.discoveredTiers).map(tier => {
    const price = state.tierPrices[tier] || 59;
    return `
      <div class="tier-chip" data-tier="${tier}" title="Click to edit price for ${tier}">
        <span>${tier}</span>
        <strong style="color: #10b981;">₹${price}</strong>
        <span style="font-size: 0.72rem;">✏️</span>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.tier-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const tier = chip.dataset.tier;
      const currentPrice = state.tierPrices[tier] || 59;
      const newPriceStr = prompt(`Enter custom monthly price in INR for tier: "${tier}"`, currentPrice);
      if (newPriceStr !== null) {
        const newPrice = parseFloat(newPriceStr);
        if (!isNaN(newPrice) && newPrice > 0) {
          state.tierPrices[tier] = newPrice;
          
          if (state.results) {
            state.results.memberships.forEach(m => {
              if (m.tier === tier) m.price = newPrice;
            });
            renderAllResults(state.results);
            renderTiersBar();
          }
        }
      }
    });
  });
}

// ── 7. Render All Results & KPI Cards ──
function renderAllResults(data) {
  let totalGrossInr = 0;
  let totalScInr = 0;
  let totalJewelsInr = 0;
  let totalJewelsCount = 0;
  let totalMemInr = 0;

  data.streams.forEach(s => {
    totalScInr += s.superchatsInr;
    totalJewelsInr += s.jewelsInr;
    totalJewelsCount += s.jewelsCount;
    totalMemInr += s.membershipsInr;
  });

  totalGrossInr = totalScInr + totalJewelsInr + totalMemInr;
  // Jewels ($0.005/jewel via 2 Jewels = 1 Ruby) already represent creator net payout; apply ~70% share only to Super Chats & Memberships
  const netTakeInr = (totalScInr + totalMemInr) * 0.70 + totalJewelsInr;

  // Update KPI Cards
  elements.kpiGrossTotal.textContent = formatCurrency(totalGrossInr);
  elements.kpiNetTotal.textContent = totalJewelsInr > 0
    ? `Est. Net Creator (~70% SC/Mem + Jewels): ${formatCurrency(netTakeInr)}`
    : `Est. Net Creator Take (~70%): ${formatCurrency(netTakeInr)}`;
  elements.kpiSuperchat.textContent = formatCurrency(totalScInr);
  elements.kpiSuperchatCount.textContent = `${data.superchats.length} Superchats recorded`;
  elements.kpiJewels.textContent = formatCurrency(totalJewelsInr);
  const jewelPerInrRate = getInrPerJewel();
  elements.kpiJewelsCount.textContent = `${totalJewelsCount.toLocaleString()} Jewels (~₹${jewelPerInrRate.toFixed(2)}/jewel creator rate)`;
  elements.kpiMemberships.textContent = formatCurrency(totalMemInr);
  elements.kpiMemberCount.textContent = `${data.memberships.length} Member joins & gifts`;
  elements.kpiUniqueDonors.textContent = data.uniqueDonors.size.toString();
  elements.kpiUniqueChatters.textContent = `${data.uniqueDonors.size} Active Donors`;

  // Update Tab Badges
  elements.badgeScTab.textContent = data.superchats.length;
  elements.badgeMemTab.textContent = data.memberships.length;
  elements.badgeJewelTab.textContent = data.jewels.length;

  // Render Currency Breakdown
  renderCurrencyBreakdown();

  // Render 4 Tables
  renderStreamsTable(data.streams);
  renderSuperchatTable(data.superchats);
  renderMembershipsTable(data.memberships);
  renderJewelsTable(data.jewels);
}

function renderStreamsTable(streams) {
  elements.streamsTableBody.innerHTML = streams.map(s => `
    <tr>
      <td>
        <div class="stream-cell">
          <span class="stream-title-text" title="${escapeHtml(s.title)}">${escapeHtml(s.title)}</span>
          <span class="stream-vid-badge">${s.vid}</span>
        </div>
      </td>
      <td>${s.date}</td>
      <td class="amount-badge">${formatCurrency(s.superchatsInr)} <small>(${s.scCount})</small></td>
      <td class="amount-badge">${formatCurrency(s.jewelsInr)}</td>
      <td class="amount-badge">${formatCurrency(s.membershipsInr)}</td>
      <td class="amount-badge gross">${formatCurrency(s.grossInr)}</td>
      <td>
        <a href="https://www.youtube.com/watch?v=${s.vid}" target="_blank" class="example-chip">Watch ↗</a>
      </td>
    </tr>
  `).join('');
}

function renderSuperchatTable(superchats) {
  const sorted = [...superchats].sort((a, b) => (b.amount_inr || b.amount) - (a.amount_inr || a.amount));

  elements.superchatTableBody.innerHTML = sorted.map((sc, idx) => {
    let rankClass = '';
    if (idx === 0) rankClass = 'top-1';
    else if (idx === 1) rankClass = 'top-2';
    else if (idx === 2) rankClass = 'top-3';

    const timeRaw = sc.timestamp || sc.time || '';
    const formattedTime = formatTimestampDisplay(timeRaw);
    const secs = parseTimestampToSeconds(timeRaw);
    const amountInr = sc.amount_inr || sc.amount;
    const tierClass = getSuperchatTierClass(amountInr);

    const timeCell = (secs !== null && sc.streamId) ? `
      <a href="https://www.youtube.com/watch?v=${sc.streamId}&t=${secs}s" target="_blank" class="timestamp-badge" title="Jump to ${formattedTime} in YouTube Video">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
        <span>${formattedTime}</span>
      </a>
    ` : `<span class="timestamp-badge" style="opacity:0.6;">${formattedTime}</span>`;

    return `
      <tr>
        <td class="rank-badge ${rankClass}">#${idx + 1}</td>
        <td>${timeCell}</td>
        <td><strong>${escapeHtml(sc.author)}</strong></td>
        <td><span class="sc-tier-badge ${tierClass}">${formatCurrency(amountInr)}</span></td>
        <td>
          <span class="pill-badge pill-red" title="Original: ${CURRENCY_METADATA[sc.currency]?.symbol || ''}${sc.amount} ${sc.currency}">
            ${CURRENCY_METADATA[sc.currency]?.symbol || ''}${sc.amount} ${sc.currency}
          </span>
        </td>
        <td><em>"${escapeHtml(sc.message || '-')}"</em></td>
        <td>
          <a href="https://www.youtube.com/watch?v=${sc.streamId}" target="_blank" class="stream-vid-badge" title="Open Stream">
            ${sc.streamId} ↗
          </a>
        </td>
      </tr>
    `;
  }).join('');
}

function renderMembershipsTable(mems) {
  elements.membershipsTableBody.innerHTML = mems.map(m => `
    <tr>
      <td><strong>${escapeHtml(m.author)}</strong></td>
      <td><span class="pill-badge pill-purple">${escapeHtml(m.type)}</span></td>
      <td>
        <strong>${escapeHtml(m.tier)}</strong>
        ${m.tenure ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(m.tenure)}</div>` : ''}
      </td>
      <td class="amount-badge">${formatCurrency(m.price)}</td>
      <td>
        <a href="https://www.youtube.com/watch?v=${m.streamId}" target="_blank" class="stream-vid-badge" title="Open Stream">
          ${m.streamId} ↗
        </a>
      </td>
    </tr>
  `).join('');
}

function renderJewelsTable(jewels) {
  elements.jewelsTableBody.innerHTML = jewels.map(j => `
    <tr>
      <td><strong>🎁 ${escapeHtml(j.giftName)}</strong></td>
      <td>${escapeHtml(j.author)}</td>
      <td>x${j.quantity}</td>
      <td><span class="pill-badge pill-amber">${j.totalJewels} Jewels</span></td>
      <td class="amount-badge">${formatCurrency(j.inrValue)}</td>
      <td>
        <a href="https://www.youtube.com/watch?v=${j.streamId}" target="_blank" class="stream-vid-badge" title="Open Stream">
          ${j.streamId} ↗
        </a>
      </td>
    </tr>
  `).join('');
}

// ── Results Sub-Tabs Switching ──
function setupResultsTabs() {
  elements.resTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.resTabBtns.forEach(b => b.classList.remove('active'));
      elements.viewPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const view = btn.dataset.view;
      state.activeView = view;
      document.getElementById(`view-${view}`).classList.add('active');
    });
  });
}

// ── Search & Sort ──
function setupSearchAndSort() {
  elements.tableSearchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!state.results) return;

    const filteredSc = state.results.superchats.filter(sc => 
      sc.author.toLowerCase().includes(query) ||
      sc.message.toLowerCase().includes(query) ||
      sc.streamId.toLowerCase().includes(query)
    );
    renderSuperchatTable(filteredSc);

    const filteredStreams = state.results.streams.filter(s =>
      s.title.toLowerCase().includes(query) ||
      s.vid.toLowerCase().includes(query)
    );
    renderStreamsTable(filteredStreams);
  });

  elements.sortSelect.addEventListener('change', (e) => {
    if (!state.results) return;
    const val = e.target.value;

    if (val === 'amount-desc') {
      state.results.superchats.sort((a, b) => (b.amount_inr || b.amount) - (a.amount_inr || a.amount));
    } else if (val === 'amount-asc') {
      state.results.superchats.sort((a, b) => (a.amount_inr || a.amount) - (b.amount_inr || b.amount));
    } else if (val === 'name-asc') {
      state.results.superchats.sort((a, b) => a.author.localeCompare(b.author));
    }
    renderSuperchatTable(state.results.superchats);
  });
}

// ── 8. Professional Financial Exports (Excel, Notepad, CSV, JSON) ──
function setupExports() {
  if (elements.exportExcelBtn) {
    elements.exportExcelBtn.addEventListener('click', exportToExcel);
  }
  if (elements.exportNotepadBtn) {
    elements.exportNotepadBtn.addEventListener('click', exportToNotepad);
  }
  if (elements.exportAllCsvBtn) {
    elements.exportAllCsvBtn.addEventListener('click', exportToCsv);
  }
}

// Excel Export (.xls HTML Spreadsheet with full styles and formatting)
function buildEarningsExcelHtml(r) {
  let totalGross = 0, totalSc = 0, totalMem = 0, totalJewels = 0;
  r.streams.forEach(s => {
    totalGross += s.grossInr;
    totalSc += s.superchatsInr;
    totalMem += s.membershipsInr;
    totalJewels += s.jewelsInr;
  });
  const netTake = (totalSc + totalMem) * 0.70 + totalJewels;
  const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  return `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
    <!--[if gte mso 9]>
    <xml>
      <x:ExcelWorkbook>
        <x:ExcelWorksheets>
          <x:ExcelWorksheet>
            <x:Name>TubeMetrix Report</x:Name>
            <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
          </x:ExcelWorksheet>
        </x:ExcelWorksheets>
      </x:ExcelWorkbook>
    </xml>
    <![endif]-->
    <style>
      body { font-family: Calibri, Arial, sans-serif; }
      .header-title { background-color: #CC0000; color: #FFFFFF; font-size: 16pt; font-weight: bold; text-align: center; }
      .header-sub { background-color: #F2F2F2; color: #333333; font-size: 10pt; font-style: italic; text-align: center; }
      .section-banner { background-color: #212121; color: #FFFFFF; font-size: 12pt; font-weight: bold; padding: 6px; }
      .kpi-label { background-color: #F8F9FA; font-weight: bold; border: 1px solid #DDDDDD; }
      .kpi-val { font-weight: bold; border: 1px solid #DDDDDD; text-align: right; }
      th { background-color: #CC0000; color: #FFFFFF; font-weight: bold; border: 1px solid #990000; padding: 6px; }
      td { border: 1px solid #E0E0E0; padding: 5px; }
      .num { text-align: right; }
      .time-col { text-align: center; font-family: Consolas, monospace; }
      .bold { font-weight: bold; }
    </style>
  </head>
  <body>
    <table>
      <tr><td colspan="7" class="header-title">TubeMetrix — YouTube Live Financial Audit Statement</td></tr>
      <tr><td colspan="7" class="header-sub">Generated On: ${dateStr} | Zero Fake Data Guarantee</td></tr>
      <tr><td colspan="7"></td></tr>
      <tr><td colspan="7" class="section-banner">1. EXECUTIVE REVENUE OVERVIEW</td></tr>
      <tr><td colspan="2" class="kpi-label">Total Streams Audited</td><td colspan="2" class="kpi-val">${r.streams.length}</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">Gross Revenue (INR)</td><td colspan="2" class="kpi-val num">₹${totalGross.toFixed(2)}</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">Est. Net Creator (~70% SC/Mem + Jewels)</td><td colspan="2" class="kpi-val num">₹${netTake.toFixed(2)}</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">Superchats & Stickers (INR)</td><td colspan="2" class="kpi-val num">₹${totalSc.toFixed(2)} (${r.superchats.length} transactions)</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">Channel Memberships (INR)</td><td colspan="2" class="kpi-val num">₹${totalMem.toFixed(2)} (${r.memberships.length} members)</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">YouTube Jewels (INR)</td><td colspan="2" class="kpi-val num">₹${totalJewels.toFixed(2)}</td><td colspan="3"></td></tr>
      <tr><td colspan="2" class="kpi-label">Unique Supporters</td><td colspan="2" class="kpi-val">${r.uniqueDonors.size}</td><td colspan="3"></td></tr>
      <tr><td colspan="7"></td></tr>
      <tr><td colspan="7" class="section-banner">2. ITEMIZED SUPERCHATS & SUPER STICKERS LOG</td></tr>
      <tr>
        <th># Rank</th>
        <th>Timestamp</th>
        <th>Donor Name</th>
        <th>Amount (INR)</th>
        <th>Currency</th>
        <th>Message</th>
        <th>Stream ID</th>
      </tr>
      ${r.superchats.map((s, idx) => {
        const timeVal = formatTimestampDisplay(s.timestamp || s.time || '');
        return `<tr>
          <td align="center">${idx + 1}</td>
          <td class="time-col">${timeVal}</td>
          <td class="bold">${escapeHtml(s.author)}</td>
          <td class="num">₹${(s.amount_inr || s.amount).toFixed(2)}</td>
          <td align="center">${s.currency}</td>
          <td>${escapeHtml(s.message || '[Super Sticker]')}</td>
          <td>${s.streamId}</td>
        </tr>`;
      }).join('')}
      <tr><td colspan="7"></td></tr>
      <tr><td colspan="7" class="section-banner">3. CHANNEL MEMBERSHIPS & SPONSORSHIPS BREAKDOWN</td></tr>
      <tr>
        <th colspan="2">Donor / Member</th>
        <th>Event Type</th>
        <th colspan="2">Tier Name / Level</th>
        <th>Est. Price (INR)</th>
        <th>Stream ID</th>
      </tr>
      ${r.memberships.map(m => `<tr>
        <td colspan="2" class="bold">${escapeHtml(m.author)}</td>
        <td>${escapeHtml(m.type)}</td>
        <td colspan="2">${escapeHtml(m.tier)} ${m.tenure ? `(${escapeHtml(m.tenure)})` : ''}</td>
        <td class="num">₹${parseFloat(m.price).toFixed(2)}</td>
        <td>${m.streamId}</td>
      </tr>`).join('')}
      <tr><td colspan="7"></td></tr>
      <tr><td colspan="7" class="section-banner">4. AUDITED STREAMS BREAKDOWN</td></tr>
      <tr>
        <th colspan="2">Stream Title</th>
        <th>Date</th>
        <th>Superchats</th>
        <th>Memberships</th>
        <th>Total Gross</th>
        <th>Video Link</th>
      </tr>
      ${r.streams.map(st => `<tr>
        <td colspan="2" class="bold">${escapeHtml(st.title)}</td>
        <td>${st.date}</td>
        <td class="num">₹${st.superchatsInr.toFixed(2)}</td>
        <td class="num">₹${st.membershipsInr.toFixed(2)}</td>
        <td class="num bold">₹${st.grossInr.toFixed(2)}</td>
        <td>https://www.youtube.com/watch?v=${st.vid}</td>
      </tr>`).join('')}
    </table>
  </body>
  </html>
  `;
}

function buildEarningsWorkbook(r) {
  if (!(window.XLSX && window.XLSX.utils)) return null;
  let totalGross = 0, totalSc = 0, totalMem = 0, totalJewels = 0;
  r.streams.forEach(s => {
    totalGross += s.grossInr;
    totalSc += s.superchatsInr;
    totalMem += s.membershipsInr;
    totalJewels += s.jewelsInr;
  });
  const netTake = (totalSc + totalMem) * 0.70 + totalJewels;
  const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const wb = window.XLSX.utils.book_new();
  const overviewAoa = [
    ['TubeMetrix — YouTube Live Financial Audit Statement (Estimated)'],
    [`Generated On: ${dateStr}`, 'Super Chats/Memberships ~70% net; Jewels at $0.005/Jewel creator payout'],
    [],
    ['Metric', 'Value'],
    ['Total Streams Audited', r.streams.length],
    ['Gross Revenue (INR)', Number(totalGross.toFixed(2))],
    ['Estimated Net Creator Take (INR)', Number(netTake.toFixed(2))],
    ['Superchats & Stickers (INR)', Number(totalSc.toFixed(2))],
    ['Superchat Transactions', r.superchats.length],
    ['Channel Memberships (INR)', Number(totalMem.toFixed(2))],
    ['Channel Membership Events', r.memberships.length],
    ['YouTube Jewels (INR)', Number(totalJewels.toFixed(2))],
    ['Unique Supporters', r.uniqueDonors ? r.uniqueDonors.size : 0],
  ];
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(overviewAoa), 'Overview');

  const scAoa = [['# Rank', 'Timestamp', 'Donor Name', 'Amount (INR)', 'Currency', 'Message', 'Stream ID']];
  (r.superchats || []).forEach((s, idx) => {
    scAoa.push([
      idx + 1,
      formatTimestampDisplay(s.timestamp || s.time || ''),
      s.author || '',
      Number((s.amount_inr || s.amount || 0).toFixed(2)),
      s.currency || '',
      s.message || '[Super Sticker]',
      s.streamId || '',
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(scAoa), 'Super Chats');

  const memAoa = [['Donor / Member', 'Event Type', 'Tier Name / Level', 'Est. Price (INR)', 'Stream ID']];
  (r.memberships || []).forEach(m => {
    memAoa.push([
      m.author || '',
      m.type || '',
      `${m.tier || ''}${m.tenure ? ` (${m.tenure})` : ''}`,
      Number(parseFloat(m.price || 0).toFixed(2)),
      m.streamId || '',
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(memAoa), 'Memberships');

  const jwlAoa = [['Sender', 'Gift Name', 'Qty', 'Jewels', 'Est. Value (INR)', 'Stream ID']];
  (r.jewels || []).forEach(j => {
    jwlAoa.push([
      j.author || '',
      j.giftName || '',
      Number(j.quantity || 1),
      Number(j.totalJewels ?? j.jewels ?? 0),
      Number(parseFloat(j.inrValue || 0).toFixed(2)),
      j.streamId || '',
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(jwlAoa), 'YouTube Jewels');

  const stAoa = [['Stream Title', 'Date', 'Superchats (INR)', 'Memberships (INR)', 'Jewels (INR)', 'Total Gross (INR)', 'Video Link']];
  (r.streams || []).forEach(st => {
    stAoa.push([
      st.title || '',
      st.date || '',
      Number((st.superchatsInr || 0).toFixed(2)),
      Number((st.membershipsInr || 0).toFixed(2)),
      Number((st.jewelsInr || 0).toFixed(2)),
      Number((st.grossInr || 0).toFixed(2)),
      `https://www.youtube.com/watch?v=${st.vid}`,
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(stAoa), 'Streams');

  return wb;
}

function exportToExcel() {
  if (!state.results) {
    alert("Please run an audit first to generate report data.");
    return;
  }
  const datePart = new Date().toISOString().split('T')[0];
  const wb = buildEarningsWorkbook(state.results);
  if (wb && typeof window.XLSX?.writeFile === 'function') {
    window.XLSX.writeFile(wb, `YouTube_Stream_Earnings_${datePart}.xlsx`);
    return;
  }
  const html = buildEarningsExcelHtml(state.results);
  downloadFile(html, `YouTube_Stream_Earnings_${datePart}.xls`, 'application/vnd.ms-excel;charset=utf-8');
}

// Arranged Notepad Export (.txt monospace aligned statement)
function buildEarningsNotepadText(r) {
  let totalGross = 0, totalSc = 0, totalMem = 0, totalJewels = 0;
  r.streams.forEach(s => {
    totalGross += s.grossInr;
    totalSc += s.superchatsInr;
    totalMem += s.membershipsInr;
    totalJewels += s.jewelsInr;
  });
  const netTake = (totalSc + totalMem) * 0.70 + totalJewels;
  const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const W = 84;
  const sep = "=".repeat(W);
  const subSep = "-".repeat(W);

  function center(text) {
    const pad = Math.max(0, Math.floor((W - text.length) / 2));
    return " ".repeat(pad) + text;
  }

  let lines = [];
  lines.push(sep);
  lines.push(center("TubeMetrix — YOUTUBE LIVE EARNINGS & AUDIT REPORT"));
  lines.push(center("Verified Financial Statement for Creators, Managers & Editors"));
  lines.push(sep);
  lines.push(`Generated On       : ${dateStr}`);
  lines.push(`Total Streams      : ${r.streams.length}`);
  lines.push(`Total Gross        : Rs. ${totalGross.toFixed(2)} INR`);
  lines.push(`Est. Net Creator   : Rs. ${netTake.toFixed(2)} INR`);
  lines.push(`Superchats Total   : Rs. ${totalSc.toFixed(2)} INR (${r.superchats.length} recorded)`);
  lines.push(`Memberships Total  : Rs. ${totalMem.toFixed(2)} INR (${r.memberships.length} members)`);
  lines.push(`YouTube Jewels     : Rs. ${totalJewels.toFixed(2)} INR (${r.jewels.length} gifts)`);
  lines.push(`Unique Donors      : ${r.uniqueDonors.size} Supporters`);
  lines.push(sep);
  lines.push("");

  // Multi-Currency Breakdown
  const fxBreakdownNp = computeCurrencyBreakdown(r.superchats);
  lines.push(subSep);
  lines.push(center("ITEMIZED MULTI-CURRENCY BREAKDOWN & FOREX CONVERSIONS"));
  lines.push(subSep);
  lines.push(
    "CURRENCY".padEnd(14) +
    "COUNT".padEnd(8) +
    "ORIGINAL SUM".padEnd(18) +
    "EXCHANGE RATE".padEnd(20) +
    `EQUIVALENT (${state.currentCurrency})`.padEnd(16) +
    "SHARE"
  );
  lines.push(subSep);
  fxBreakdownNp.items.forEach(b => {
    lines.push(
      b.currency.padEnd(14) +
      b.count.toString().padEnd(8) +
      `${b.symbol} ${b.originalSum.toFixed(b.decimals)}`.padEnd(18) +
      `1 ${b.currency} = Rs. ${b.rateToInr}`.padEnd(20) +
      formatCurrency(b.inrSum).padEnd(16) +
      `${b.sharePct.toFixed(1)}%`
    );
  });
  lines.push(subSep);
  lines.push(`COMBINED SUPERCHATS GRAND TOTAL: ${formatCurrency(fxBreakdownNp.grandTotalInr)}`);
  lines.push(subSep);
  lines.push("");

  // Superchats Breakdown
  lines.push(subSep);
  lines.push(center(`SUPERCHATS & STICKERS ITEMIZED (${r.superchats.length})`));
  lines.push(subSep);
  lines.push(
    "#".padEnd(4) +
    "TIME".padEnd(10) +
    "DONOR NAME".padEnd(24) +
    "AMOUNT (INR)".padEnd(16) +
    "MESSAGE"
  );
  lines.push(subSep);

  const sortedSc = [...r.superchats].sort((a, b) => (b.amount_inr || b.amount) - (a.amount_inr || a.amount));
  sortedSc.forEach((s, idx) => {
    const rank = String(idx + 1).padEnd(4);
    const timeVal = formatTimestampDisplay(s.timestamp || s.time || '').padEnd(10);
    const donor = (s.author.length > 22 ? s.author.substring(0, 21) + "…" : s.author).padEnd(24);
    const amt = `Rs. ${(s.amount_inr || s.amount).toFixed(2)}`.padEnd(16);
    const msg = (s.message || "[Super Sticker]").replace(/\r?\n/g, ' ');
    lines.push(rank + timeVal + donor + amt + msg);
  });
  lines.push(subSep);
  lines.push("");

  // Memberships Breakdown
  if (r.memberships.length > 0) {
    lines.push(subSep);
    lines.push(center(`CHANNEL MEMBERSHIPS & SPONSORSHIPS (${r.memberships.length})`));
    lines.push(subSep);
    lines.push(
      "DONOR NAME".padEnd(24) +
      "EVENT TYPE".padEnd(22) +
      "TIER / LEVEL".padEnd(24) +
      "EST. VALUE"
    );
    lines.push(subSep);
    r.memberships.forEach(m => {
      const donor = (m.author.length > 22 ? m.author.substring(0, 21) + "…" : m.author).padEnd(24);
      const evType = (m.type.length > 20 ? m.type.substring(0, 19) + "…" : m.type).padEnd(22);
      const tier = (m.tier.length > 22 ? m.tier.substring(0, 21) + "…" : m.tier).padEnd(24);
      const val = `Rs. ${parseFloat(m.price).toFixed(2)}`;
      lines.push(donor + evType + tier + val);
    });
    lines.push(subSep);
    lines.push("");
  }

  // Streams Summary
  lines.push(subSep);
  lines.push(center(`STREAMS LIST AUDITED (${r.streams.length})`));
  lines.push(subSep);
  r.streams.forEach((st, idx) => {
    lines.push(`[Stream ${idx + 1}] ${st.title}`);
    lines.push(`           Video ID : ${st.vid} | Date: ${st.date}`);
    lines.push(`           Gross    : Rs. ${st.grossInr.toFixed(2)} | Superchats: Rs. ${st.superchatsInr.toFixed(2)} | Memberships: Rs. ${st.membershipsInr.toFixed(2)}`);
    lines.push(`           URL      : https://www.youtube.com/watch?v=${st.vid}`);
    lines.push("");
  });

  lines.push(sep);
  lines.push(center("END OF TubeMetrix AUDIT REPORT — VERIFIED GENUINE DATA"));
  lines.push(sep);

  return lines.join("\r\n");
}

function exportToNotepad() {
  if (!state.results) {
    alert("Please run an audit first to generate report data.");
    return;
  }
  const textContent = buildEarningsNotepadText(state.results);
  downloadFile(textContent, `YouTube_Stream_Earnings_${new Date().toISOString().split('T')[0]}.txt`, 'text/plain;charset=utf-8');
}

// CSV Export
function buildEarningsCsvText(r) {
  let csv = "Category,Timestamp,Donor/Author,Amount (INR),Details,Stream ID\n";
  r.superchats.forEach(s => {
    csv += `Superchat,"${s.timestamp || s.time || ''}","${s.author.replace(/"/g, '""')}",${s.amount_inr || s.amount},"${(s.message || '').replace(/"/g, '""')}",${s.streamId}\n`;
  });
  r.jewels.forEach(j => {
    csv += `Jewel Gift,"--:--","${j.author.replace(/"/g, '""')}",${j.inrValue},"${j.giftName} (x${j.quantity})",${j.streamId}\n`;
  });
  r.memberships.forEach(m => {
    csv += `Membership,"--:--","${m.author.replace(/"/g, '""')}",${m.price},"${m.tier} (${m.tenure || ''})",${m.streamId}\n`;
  });
  return csv;
}

function buildEarningsBundleFiles(r, label = '') {
  const safeBase = 'TubeMetrix_Earnings';
  const jsonPayload = {
    kind: 'earnings',
    label: label || `Earnings Audit (${r.streams?.length || 0} Streams)`,
    exportedAt: new Date().toISOString(),
    accumulator: serializeAccumulator(r),
    discoveredTiers: Array.from(state.discoveredTiers || []),
    tierPrices: { ...(state.tierPrices || {}) },
    metrics: { ...(state.metrics || {}) },
  };
  const wb = buildEarningsWorkbook(r);
  const xlsxBytes = wb && typeof window.XLSX?.write === 'function'
    ? window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    : null;
  return [
    { name: `${safeBase}_Report.json`, content: JSON.stringify(jsonPayload, null, 2) },
    xlsxBytes
      ? { name: `${safeBase}_Statement.xlsx`, content: new Uint8Array(xlsxBytes) }
      : { name: `${safeBase}_Statement.xls`, content: buildEarningsExcelHtml(r) },
    { name: `${safeBase}_Summary.txt`, content: buildEarningsNotepadText(r) },
    { name: `${safeBase}_Items.csv`, content: buildEarningsCsvText(r) },
  ];
}

function exportToCsv() {
  if (!state.results) {
    alert("Please run an audit first to generate report data.");
    return;
  }
  const csv = buildEarningsCsvText(state.results);
  downloadFile(csv, `YouTube_Stream_Earnings_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
}

function downloadFile(content, fileName, contentType) {
  const a = document.createElement("a");
  const file = new Blob([content], { type: contentType });
  a.href = URL.createObjectURL(file);
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(a.href);
}


// ── Mobile Horizontal Scroll Hint & Micro-Nudge Engine ──
function initMobileScrollHints() {
  const configs = [
    { containerId: 'mainPageNav', hintId: 'pageNavHint' },
    { containerId: 'toolModeTabs', hintId: 'modeTabsHint' }
  ];

  configs.forEach(({ containerId, hintId }) => {
    const container = document.getElementById(containerId);
    const hint = document.getElementById(hintId);
    if (!container || !hint) return;

    function updateHint() {
      const maxScroll = container.scrollWidth - container.clientWidth;
      if (maxScroll <= 8) {
        hint.style.display = 'none';
      } else if (container.scrollLeft >= 20) {
        hint.style.opacity = '0';
        hint.style.transform = 'translateX(6px)';
        hint.style.pointerEvents = 'none';
      } else {
        hint.style.display = 'flex';
        hint.style.opacity = '1';
        hint.style.transform = 'translateX(0)';
        hint.style.pointerEvents = 'auto';
      }
    }

    // Tap on the glass button to smoothly scroll right
    hint.addEventListener('click', (e) => {
      e.preventDefault();
      container.scrollBy({ left: 140, behavior: 'smooth' });
    });

    container.addEventListener('scroll', updateHint, { passive: true });
    window.addEventListener('resize', updateHint, { passive: true });
    updateHint();

    // Subtle micro-nudge after page load to demonstrate swiping to the user
    if (window.innerWidth <= 640) {
      setTimeout(() => {
        const maxScroll = container.scrollWidth - container.clientWidth;
        if (maxScroll > 15 && container.scrollLeft === 0) {
          container.scrollTo({ left: 35, behavior: 'smooth' });
          setTimeout(() => {
            container.scrollTo({ left: 0, behavior: 'smooth' });
          }, 500);
        }
      }, 600);
    }
  });
}


// ──────────────────────────────────────────
// STREAM AUDIT BREAKDOWN ENGINE (Interactive Category Inspector)
// ──────────────────────────────────────────
let streamAuditList = [];
let currentAuditFilter = 'all';
let isAuditTableExpanded = true;

function initStreamAuditSystem(streamObjects, totalCount) {
  streamAuditList = [];
  currentAuditFilter = 'all';
  isAuditTableExpanded = true;
  const auditBox = document.getElementById('streamAuditBox');
  if (auditBox) auditBox.style.display = totalCount > 1 ? 'block' : 'none';

  if (Array.isArray(streamObjects) && streamObjects.length > 0) {
    streamAuditList = streamObjects.map((s, idx) => ({
      idx: idx + 1,
      vid: s.id || extractVideoId(s.url || '') || `stream_${idx+1}`,
      url: s.url || `https://www.youtube.com/watch?v=${s.id}`,
      title: s.title || `Live Stream [${s.id || idx + 1}]`,
      date: s.date || '',
      status: s.is_members_only ? 'members_only' : (s.is_private ? 'private' : 'pending'),
      reason: s.is_members_only ? 'Channel Membership Required' : (s.is_private ? 'Private Stream' : 'Waiting in audit queue...'),
      info: ''
    }));
  }
  renderStreamAuditTable();
}

function recordStreamAuditItem(item) {
  const existingIdx = streamAuditList.findIndex(x => x.vid === item.vid || x.url === item.url);
  if (existingIdx !== -1) {
    streamAuditList[existingIdx] = { ...streamAuditList[existingIdx], ...item };
  } else {
    streamAuditList.push({
      idx: streamAuditList.length + 1,
      ...item
    });
  }
  renderStreamAuditTable();
}

function renderStreamAuditTable() {
  const tbody = document.getElementById('streamAuditTbody');
  if (!tbody) return;

  const total = streamAuditList.length;
  const processed = streamAuditList.filter(x => x.status === 'processed').length;
  const members = streamAuditList.filter(x => x.status === 'members_only' || x.status === 'private').length;
  const nochat = streamAuditList.filter(x => x.status === 'no_chat').length;
  const failed = streamAuditList.filter(x => x.status === 'failed').length;
  const checkedCount = processed + members + nochat + failed;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('pillCountAll', checkedCount > 0 ? checkedCount : total);
  setTxt('pillCountProcessed', processed);
  setTxt('pillCountMembers', members);
  setTxt('pillCountNoChat', nochat);
  setTxt('pillCountFailed', failed);
  setTxt('auditCheckedBadge', `${checkedCount} of ${total} Checked`);

  const filtered = streamAuditList.filter(x => {
    if (x.status === 'pending' && checkedCount > 0 && currentAuditFilter !== 'all') return false;
    if (currentAuditFilter === 'all') return x.status !== 'pending' || checkedCount === 0;
    if (currentAuditFilter === 'processed') return x.status === 'processed';
    if (currentAuditFilter === 'members_only') return x.status === 'members_only' || x.status === 'private';
    if (currentAuditFilter === 'no_chat') return x.status === 'no_chat';
    if (currentAuditFilter === 'failed') return x.status === 'failed';
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 24px;">No streams found in "${currentAuditFilter.replace('_', ' ').toUpperCase()}" category.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((item, i) => {
    let badgeClass = 'processed';
    let badgeLabel = '✅ Processed';
    if (item.status === 'members_only') {
      badgeClass = 'members_only';
      badgeLabel = '🔒 Members-Only';
    } else if (item.status === 'private') {
      badgeClass = 'members_only';
      badgeLabel = '🔒 Private';
    } else if (item.status === 'no_chat') {
      badgeClass = 'no_chat';
      badgeLabel = '⚠️ Chat Disabled';
    } else if (item.status === 'failed') {
      badgeClass = 'failed';
      badgeLabel = '❌ Failed';
    } else if (item.status === 'pending') {
      badgeClass = 'pending';
      badgeLabel = '⏳ Pending';
    }

    const detailText = item.info || item.reason || '—';
    const cleanUrl = item.url || `https://www.youtube.com/watch?v=${item.vid}`;

    return `
      <tr>
        <td style="color: var(--text-muted); font-size: 0.78rem;">${item.idx || i + 1}</td>
        <td>
          <a href="${cleanUrl}" target="_blank" rel="noopener noreferrer" class="stream-title-link" title="Open on YouTube">
            <span>${escapeHtml(item.title || item.vid)}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
          </a>
        </td>
        <td style="color: var(--text-muted); font-size: 0.8rem; white-space: nowrap;">${item.date || '—'}</td>
        <td><span class="audit-status-badge ${badgeClass}">${badgeLabel}</span></td>
        <td style="font-size: 0.82rem; color: var(--text-secondary);">${escapeHtml(detailText)}</td>
      </tr>
    `;
  }).join('');
}

function setupAuditFilterListeners() {
  document.querySelectorAll('#earningsMetricsGrid .metric-chip.clickable').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#earningsMetricsGrid .metric-chip.clickable').forEach(c => c.classList.remove('active-filter'));
      chip.classList.add('active-filter');
      currentAuditFilter = chip.dataset.filter || 'all';

      document.querySelectorAll('#auditFilterPills .audit-pill').forEach(p => {
        p.classList.toggle('active', p.dataset.filter === currentAuditFilter);
      });

      const wrap = document.getElementById('streamAuditTableWrap');
      const box = document.getElementById('streamAuditBox');
      if (box) box.style.display = 'block';
      if (wrap) wrap.style.display = 'block';
      const label = document.getElementById('auditToggleLabel');
      if (label) label.textContent = 'Hide List';
      isAuditTableExpanded = true;

      renderStreamAuditTable();
    });
  });

  document.querySelectorAll('#auditFilterPills .audit-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#auditFilterPills .audit-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentAuditFilter = pill.dataset.filter || 'all';

      document.querySelectorAll('#earningsMetricsGrid .metric-chip.clickable').forEach(c => {
        c.classList.toggle('active-filter', c.dataset.filter === currentAuditFilter);
      });

      renderStreamAuditTable();
    });
  });

  const toggleBtn = document.getElementById('toggleAuditTableBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      isAuditTableExpanded = !isAuditTableExpanded;
      const wrap = document.getElementById('streamAuditTableWrap');
      const label = document.getElementById('auditToggleLabel');
      if (wrap) wrap.style.display = isAuditTableExpanded ? 'block' : 'none';
      if (label) label.textContent = isAuditTableExpanded ? 'Hide List' : 'Show List';
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupAuditFilterListeners();
  try {
    if (!sessionStorage.getItem('tm_api_warm')) {
      sessionStorage.setItem('tm_api_warm', '1');
      setTimeout(() => { fetch(`${API_BASE}/health`, { method: 'GET' }).catch(() => {}); }, 1200);
    }
  } catch (_) {}
});
