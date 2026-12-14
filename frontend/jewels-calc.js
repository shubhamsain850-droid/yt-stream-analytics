/**
 * TubeMetrix — YouTube Jewels & Rubies Calculator & Live Stream Auditor
 * 1. Automatic Live Stream Chat Replay Auditor (Direct YouTube Public API via Hugging Face Backend)
 * 2. Instant Client-Side Unit Economics Calculator (Official 2 Jewels = 1 Ruby formula)
 * 3. 100% Free & Frictionless: Zero sign-in or credits required.
 */

(function () {
  'use strict';

  const API_ENDPOINT = 'https://tubemetrix-ap.onrender.com/api/youtube/analyze-stream';
  let usdToInrRate = 86.85; // Live fallback, synced with open.er-api.com
  const USD_PER_JEWEL_CREATOR = 0.005; // 2 Jewels = 1 Ruby = $0.01 USD => $0.005/Jewel (~₹0.43 at ₹86.85/USD)
  const INR_PER_JEWEL_VIEWER = 1.20;  // Approx. retail bundle price in India

  // Active state for current audit result
  let currentAuditData = null;

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initCurrency();
    initMobileScrollHints();
    initForex();
    initInteractiveCalculator();
    initStreamAuditor();
    updateJewelsSingleCostBar();
    window.addEventListener('tubemetrix:auth-updated', updateJewelsSingleCostBar);
    if (window.TubeMetrixAuth?.whenReady) {
      window.TubeMetrixAuth.whenReady().then(updateJewelsSingleCostBar);
    }
    checkUrlParams();
  });

  function updateJewelsSingleCostBar() {
    const bar = document.getElementById('jewelsSingleCostBar');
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
      sub = 'Sign in free with Google to run 3 live stream Jewels audits/week (offline converter below stays free anytime).';
      btnLabel = '🔑 Sign In Free (3/Wk)';
      btnAction = 'auth';
    } else if (freeLeft > 0) {
      title = `✅ Free Quota Ready (${freeLeft}/3 weekly audits left)`;
      sub = 'Live stream Jewels audit covered by your weekly allowance (0 Credits deducted).';
    } else if (credits < 1) {
      toneClass = 'is-danger';
      title = '⚠️ Weekly Free Limit Used (3/3) & 0 Credits Available';
      sub = 'Top up never-expiring Credits (1 CR = 1 Stream Audit • from ₹49 / $2.99) to audit more live streams.';
      btnLabel = '💎 Buy Credits';
    } else {
      title = `✅ Ready: 1 CR • ${credits} CR Available`;
      sub = 'Weekly free runs used (3/3). Auditing a live stream deducts 1 Credit.';
    }

    bar.className = `tm-preflight-cost-bar ${toneClass}`.trim();
    bar.innerHTML = `
      <div class="tm-preflight-copy">
        <div class="tm-preflight-title">${title}</div>
        <div class="tm-preflight-sub">${sub}</div>
      </div>
      ${btnLabel ? `<button type="button" class="tm-preflight-buy-btn" id="jewelsPreflightBuyBtn">${btnLabel}</button>` : ''}
    `;
    bar.style.display = 'flex';

    const btn = bar.querySelector('#jewelsPreflightBuyBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        if (btnAction === 'auth') {
          auth?.openAuthModal?.('Sign in with Google to unlock 3 free weekly live stream Jewels audits!');
        } else {
          auth?.openCreditsModal?.('Weekly free limit reached (3/3 used). Buy Credits (from ₹49 / $2.99) — 1 CR = 1 Full Stream Audit!', { neededCredits: 1 });
        }
      });
    }
  }
  window.refreshSingleQuotaBars = updateJewelsSingleCostBar;

  // ─────────────────────────────────────────────
  // 1. Theme Management
  // ─────────────────────────────────────────────
  function initTheme() {
    const saved = localStorage.getItem('TubeMetrix_theme') || localStorage.getItem('theme') || 'dark';
    applyTheme(saved);
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = cur === 'light' ? 'dark' : 'light';
        applyTheme(next);
      });
    }
  }

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    document.body.className = t === 'light' ? 'light-mode' : '';
    localStorage.setItem('TubeMetrix_theme', t);
    localStorage.setItem('theme', t);
    const icon = document.getElementById('themeIcon');
    const txt = document.getElementById('themeText');
    if (icon) icon.textContent = t === 'light' ? '🌙' : '☀️';
    if (txt) txt.textContent = t === 'light' ? 'Dark' : 'Light';
  }

  // Currency Switcher Sync
  function initCurrency() {
    const saved = localStorage.getItem('TubeMetrix_currency') || 'INR';
    const currBtns = document.querySelectorAll('.currency-switch .curr-btn[data-curr]');
    const moreSelect = document.getElementById('moreCurrencySelect');

    function setCurr(c) {
      localStorage.setItem('TubeMetrix_currency', c);
      currBtns.forEach(b => {
        if (b.dataset.curr === c) b.classList.add('active');
        else b.classList.remove('active');
      });
      if (moreSelect) {
        if (!['INR', 'USD', 'EUR'].includes(c)) moreSelect.value = c;
        else moreSelect.selectedIndex = 0;
      }
    }

    currBtns.forEach(b => {
      b.addEventListener('click', () => setCurr(b.dataset.curr));
    });

    if (moreSelect) {
      moreSelect.addEventListener('change', (e) => {
        if (e.target.value) setCurr(e.target.value);
      });
    }

    setCurr(saved);
  }

  // Mobile horizontal nav scroll cue
  function initMobileScrollHints() {
    const container = document.getElementById('mainPageNav');
    const hint = document.getElementById('pageNavHint');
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
        hint.style.display = 'block';
        hint.style.opacity = '1';
        hint.style.transform = 'none';
        hint.style.pointerEvents = 'auto';
      }
    }

    container.addEventListener('scroll', updateHint, { passive: true });
    window.addEventListener('resize', updateHint);
    updateHint();

    hint.addEventListener('click', () => {
      container.scrollBy({ left: 160, behavior: 'smooth' });
    });
  }

  // ─────────────────────────────────────────────
  // 2. Live Forex Rate
  // ─────────────────────────────────────────────
  async function initForex() {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (res.ok) {
        const data = await res.json();
        if (data?.rates?.INR) {
          usdToInrRate = data.rates.INR;
          const rateBadge = document.getElementById('forexRateBadge');
          if (rateBadge) {
            rateBadge.textContent = `Live Forex: $1 USD = ₹${usdToInrRate.toFixed(2)} INR`;
          }
          updateGiftCatalogRates();
          recalcInteractive();
          if (currentAuditData) {
            renderAuditResults(currentAuditData);
          }
        }
      }
    } catch (e) {
      // Keep default fallback
    }
  }

  function updateGiftCatalogRates() {
    document.querySelectorAll('.gift-preset-card').forEach(card => {
      const jewels = parseInt(card.dataset.jewels, 10);
      if (!isNaN(jewels)) {
        const rubies = jewels / 2;
        const takeInr = rubies * 0.01 * usdToInrRate;
        const label = card.querySelector('.gift-take-label');
        if (label) {
          label.textContent = `Take: ~₹${takeInr >= 100 ? Math.round(takeInr).toLocaleString() : takeInr.toFixed(2)}`;
        }
      }
    });
  }

  // ─────────────────────────────────────────────
  // 3. Interactive Instant Calculator (What-If Math)
  // ─────────────────────────────────────────────
  function initInteractiveCalculator() {
    const input = document.getElementById('calcJewelsInput');
    if (!input) return;

    input.addEventListener('input', () => {
      const val = parseInt(input.value.replace(/[^0-9]/g, ''), 10);
      document.querySelectorAll('.jewel-preset-chip').forEach(c => {
        if (parseInt(c.dataset.jewels, 10) === val) {
          c.classList.add('active');
        } else {
          c.classList.remove('active');
        }
      });
      recalcInteractive();
    });

    // Preset chips
    document.querySelectorAll('.jewel-preset-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.jewel-preset-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const count = parseInt(chip.dataset.jewels, 10);
        if (!isNaN(count)) {
          input.value = count;
          recalcInteractive();
        }
      });
    });

    // Gift quick-click cards
    document.querySelectorAll('.gift-preset-card').forEach(card => {
      card.addEventListener('click', () => {
        const count = parseInt(card.dataset.jewels, 10);
        if (!isNaN(count)) {
          input.value = count;
          document.querySelectorAll('.jewel-preset-chip').forEach(c => {
            if (parseInt(c.dataset.jewels, 10) === count) {
              c.classList.add('active');
            } else {
              c.classList.remove('active');
            }
          });
          recalcInteractive();
          const calcCard = document.getElementById('calcJewelsInput');
          if (calcCard) calcCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    // Category filter tabs & search input for gifts catalog
    let activeGiftFilter = 'all';
    const giftSearchEl = document.getElementById('giftCatalogSearchInput');

    function applyGiftCatalogFilters() {
      const q = (giftSearchEl?.value || '').trim().toLowerCase();
      document.querySelectorAll('#giftsGridContainer .gift-preset-card').forEach(card => {
        const cats = (card.dataset.cat || '').toLowerCase().split(/\s+/).filter(Boolean);
        const title = (card.querySelector('[title]')?.getAttribute('title') || card.textContent || '').toLowerCase();
        const catOk = activeGiftFilter === 'all' || cats.includes(activeGiftFilter);
        const searchOk = !q || title.includes(q);
        card.style.display = (catOk && searchOk) ? 'block' : 'none';
      });
    }

    document.querySelectorAll('#giftCategoryTabs button[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#giftCategoryTabs button[data-filter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeGiftFilter = btn.dataset.filter || 'all';
        applyGiftCatalogFilters();
      });
    });

    if (giftSearchEl) {
      giftSearchEl.addEventListener('input', applyGiftCatalogFilters);
    }

    updateGiftCatalogRates();
    recalcInteractive();
  }

  function recalcInteractive() {
    const input = document.getElementById('calcJewelsInput');
    if (!input) return;

    let jewels = parseInt(input.value.replace(/[^0-9]/g, ''), 10);
    if (isNaN(jewels) || jewels < 0) jewels = 0;

    // Official YouTube Virtual Items Conversion:
    // 1 Jewel = $0.005 USD Net Creator Payout (Tracked in YouTube Studio as 2 Jewels = 1 Ruby = $0.01 USD)
    const creatorUsd = jewels * 0.005;
    const creatorInr = creatorUsd * usdToInrRate;
    const inrPerJewel = jewels > 0 ? (creatorInr / jewels).toFixed(2) : (0.005 * usdToInrRate).toFixed(2);

    // Fan Spend Estimation: Based on official YouTube India packs (~₹1.19 - ₹1.90 / jewel)
    let fanCostInr = 0;
    if (jewels <= 50) fanCostInr = jewels * 1.90;
    else if (jewels <= 300) fanCostInr = jewels * 1.60;
    else if (jewels <= 700) fanCostInr = jewels * 1.37;
    else if (jewels <= 1500) fanCostInr = jewels * 1.27;
    else fanCostInr = jewels * 1.19;

    // Update 4 Real-time KPI Cards
    setElText('calcInrVal', `₹${(creatorInr >= 100 ? Math.round(creatorInr) : creatorInr.toFixed(2)).toLocaleString()}`);
    setElText('calcInrSub', `~₹${inrPerJewel} net in Bank`);
    setElText('calcUsdVal', `$${creatorUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    setElText('calcJewelsVal', `${jewels.toLocaleString()} 💎`);
    setElText('calcFanCostVal', `~₹${Math.round(fanCostInr).toLocaleString()}`);

    const formulaEl = document.getElementById('calcFormulaNote');
    if (formulaEl) {
      formulaEl.innerHTML = `💡 YouTube Formula: <strong>${jewels.toLocaleString()} Jewels = $${creatorUsd.toFixed(2)} USD (≈ ₹${Math.round(creatorInr).toLocaleString()}) Net Creator Take</strong>. <span style="opacity: 0.85;">Fan spent ~₹${Math.round(fanCostInr).toLocaleString()} in app bundle. (In YouTube Studio backend, 2 Jewels = 1 Ruby = $0.01 USD).</span>`;
    }

    // Legacy fallbacks
    setElText('calcRubiesVal', (jewels / 2).toLocaleString());
    setElText('resJewels', jewels.toLocaleString());
    setElText('resUsd', `$${creatorUsd.toFixed(2)} USD`);
    setElText('resInr', `₹${Math.round(creatorInr).toLocaleString()}`);
  }

  // ─────────────────────────────────────────────
  // 4. Live Stream URL Jewels & Rubies Auditor
  // ─────────────────────────────────────────────
  function initStreamAuditor() {
    const input = document.getElementById('auditStreamUrlInput');
    const pasteBtn = document.getElementById('pasteAuditUrlBtn');
    const auditBtn = document.getElementById('startJewelsAuditBtn');
    const demoBtn = document.getElementById('loadSampleStreamBtn');
    const dismissErrBtn = document.getElementById('dismissErrorBtn');
    const copyBtn = document.getElementById('copyAuditSummaryBtn');
    const csvBtn = document.getElementById('downloadAuditCsvBtn');
    const resetBtn = document.getElementById('resetAuditBtn');

    if (pasteBtn && input) {
      pasteBtn.addEventListener('click', async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text) {
            input.value = text.trim();
            input.focus();
          }
        } catch (e) {
          input.focus();
        }
      });
    }

    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeStreamAudit();
        }
      });
    }

    if (auditBtn) {
      auditBtn.addEventListener('click', executeStreamAudit);
    }

    if (demoBtn) {
      demoBtn.addEventListener('click', loadDemoStream);
    }

    if (dismissErrBtn) {
      dismissErrBtn.addEventListener('click', () => {
        hideEl('auditErrorBanner');
        hideEl('auditErrorState');
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', copyAuditSummary);
    }

    if (csvBtn) {
      csvBtn.addEventListener('click', downloadAuditCsv);
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (input) input.value = '';
        currentAuditData = null;
        hideEl('auditResultsContainer');
        hideEl('auditErrorBanner');
        hideEl('auditErrorState');
        hideEl('auditStatusTicker');
        hideEl('auditLoadingState');
      });
    }
  }

  async function executeStreamAudit() {
    const input = document.getElementById('auditStreamUrlInput');
    if (!input) return;

    const raw = input.value.trim();
    const vid = extractVideoId(raw);

    if (!vid) {
      showError('Invalid YouTube Stream Link', 'Please enter a valid YouTube Live Stream URL or Video ID (e.g. https://www.youtube.com/watch?v=... or live/...).');
      input.focus();
      return;
    }

    if (window.TubeMetrixAuth) {
      if (typeof window.TubeMetrixAuth.authorizeRun === 'function') {
        const ok = await window.TubeMetrixAuth.authorizeRun(1, { mode: 'single', credits: 1, checkOnly: true });
        updateJewelsSingleCostBar();
        if (!ok) return;
      } else if (typeof window.TubeMetrixAuth.checkQuota === 'function') {
        if (!window.TubeMetrixAuth.checkQuota(1, { mode: 'single' })) return;
      }
    }

    hideEl('auditErrorBanner');
    hideEl('auditErrorState');
    hideEl('auditResultsContainer');

    const ticker = document.getElementById('auditStatusTicker');
    const statusMsg = document.getElementById('auditStatusMsg');
    const statusPct = document.getElementById('auditStatusPct');
    const progressBar = document.getElementById('auditProgressBar');

    if (ticker) ticker.style.display = 'block';
    if (statusMsg) statusMsg.textContent = 'Connecting to YouTube Live Replay...';
    if (statusPct) statusPct.textContent = '20%';
    if (progressBar) progressBar.style.width = '20%';

    const auditBtn = document.getElementById('startJewelsAuditBtn');
    if (auditBtn) auditBtn.disabled = true;

    // Loading status animation ticker
    const tickerMsgs = [
      { msg: 'Streaming public live chat replay...', pct: '45%' },
      { msg: 'Extracting giftMessageViewModel events...', pct: '70%' },
      { msg: 'Calculating Jewels, Rubies & Net Payout...', pct: '90%' }
    ];
    let tickerIdx = 0;
    const tickerInterval = setInterval(() => {
      if (tickerIdx < tickerMsgs.length) {
        if (statusMsg) statusMsg.textContent = tickerMsgs[tickerIdx].msg;
        if (statusPct) statusPct.textContent = tickerMsgs[tickerIdx].pct;
        if (progressBar) progressBar.style.width = tickerMsgs[tickerIdx].pct;
        tickerIdx++;
      }
    }, 1200);

    try {
      const renderHeaders = window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('extract')
        : { 'Content-Type': 'application/json' };
      const resp = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: renderHeaders,
        body: JSON.stringify({ url: `https://www.youtube.com/watch?v=${vid}` }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(85000) : undefined
      });

      clearInterval(tickerInterval);
      if (ticker) ticker.style.display = 'none';
      hideEl('auditLoadingState');
      if (auditBtn) auditBtn.disabled = false;

      if (!resp.ok) {
        showError('Audit Request Failed', `The server returned error ${resp.status}. Please check your connection or try again.`);
        return;
      }

      const resData = await resp.json();

      if (!resData.success) {
        const errorMsg = resData.message || 'Live chat replay was not found or is disabled for this stream.';
        showError('Live Chat Replay Unavailable', errorMsg);
        return;
      }

      if (window.TubeMetrixAuth && typeof window.TubeMetrixAuth.authorizeRun === 'function') {
        const charged = await window.TubeMetrixAuth.authorizeRun(1, { mode: 'single', credits: 1 });
        updateJewelsSingleCostBar();
        if (!charged) {
          return;
        }
      }

      let finalTitle = resData.title || `Live Stream [${vid}]`;
      let finalChannel = resData.channel || resData.data?.channel || 'YouTube Creator';

      // Fast oEmbed lookup to get the real YouTube title and creator name if backend returned fallback
      if (!finalTitle || finalTitle.startsWith('Live Stream [')) {
        try {
          const oeResp = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${vid}`);
          if (oeResp.ok) {
            const oeData = await oeResp.json();
            if (oeData.title) finalTitle = oeData.title;
            if (oeData.author_name) finalChannel = oeData.author_name;
          }
        } catch (oeErr) {
          // ignore fallback
        }
      }

      currentAuditData = {
        vid: vid,
        title: finalTitle,
        channel: finalChannel,
        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        data: resData.data || {}
      };

      renderAuditResults(currentAuditData);

    } catch (err) {
      clearInterval(tickerInterval);
      if (ticker) ticker.style.display = 'none';
      hideEl('auditLoadingState');
      if (auditBtn) auditBtn.disabled = false;
      showError('Connection Error', 'Could not communicate with the stream audit service. Please verify your internet connection.');
    }
  }

  // ─────────────────────────────────────────────
  // 5. Render Audit Results
  // ─────────────────────────────────────────────
  function renderAuditResults(audit) {
    if (!audit) return;

    const streamData = audit.data || {};
    const jewelsList = streamData.jewels || [];
    const totals = streamData.totals || {};

    const vid = audit.vid;
    const title = audit.title;
    const channel = audit.channel;
    const thumb = audit.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

    // 1. Stream Header Bar
    const thumbEl = document.getElementById('resStreamThumb');
    if (thumbEl) {
      thumbEl.src = thumb;
      thumbEl.onerror = () => { thumbEl.src = 'https://tubemetrix.net/og-image.png'; };
    }
    setElText('resStreamTitle', title);
    setElText('resStreamId', `ID: ${vid}`);
    setElText('resStreamChannel', channel);
    const linkEl = document.getElementById('resStreamLink');
    if (linkEl) {
      linkEl.href = `https://www.youtube.com/watch?v=${vid}`;
    }

    // 2. Calculate Totals
    let totalJewels = 0;
    let totalGiftsComboed = 0;

    jewelsList.forEach(j => {
      totalJewels += (j.jewels || 0);
      totalGiftsComboed += (j.quantity || 1);
    });

    if (totals.jewels_count && totals.jewels_count > totalJewels) {
      totalJewels = totals.jewels_count;
    }

    const rubies = totalJewels / 2;
    const creatorUsd = rubies * 0.01;
    const creatorInr = creatorUsd * usdToInrRate;

    // Donors & supporters set
    const uniqueDonorsSet = new Set();
    jewelsList.forEach(j => {
      if (j.author) uniqueDonorsSet.add(j.author);
    });
    const donorsCount = uniqueDonorsSet.size;

    const kpiBanner = document.getElementById('resKpiBanner');
    const formatBadge = document.getElementById('resFormatBadge');
    const zeroNotice = document.getElementById('resZeroAllNotice');
    const giftsSection = document.getElementById('resGiftsTableSection');
    const lbSection = document.getElementById('resLeaderboardSection');

    // ──────────────────────────────────────────────────────────
    // CASE A: Stream received YouTube Jewels (> 0 Jewels)
    // ──────────────────────────────────────────────────────────
    if (totalJewels > 0 || jewelsList.length > 0) {
      if (formatBadge) {
        formatBadge.style.display = 'inline-block';
        formatBadge.className = 'pill-badge pill-purple';
        formatBadge.textContent = 'Virtual Items & Jewels';
      }
      if (zeroNotice) zeroNotice.style.display = 'none';
      if (giftsSection) giftsSection.style.display = 'block';
      if (lbSection) lbSection.style.display = 'block';

      if (kpiBanner) {
        kpiBanner.innerHTML = `
          <div class="kpi-card highlight">
            <span class="kpi-badge">Net Creator Earnings</span>
            <div class="kpi-amount" style="color: #10b981;">₹${Math.round(creatorInr).toLocaleString()}</div>
            <span class="kpi-sub">approx. $${creatorUsd.toFixed(2)} USD (at ₹${usdToInrRate.toFixed(2)}/USD)</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Total Jewels Sent</span>
              <span class="pill-badge pill-purple">${totalJewels.toLocaleString()} 💎</span>
            </div>
            <div class="kpi-value">${totalJewels.toLocaleString()}</div>
            <span class="kpi-note">${totalGiftsComboed.toLocaleString()} virtual gifts received</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Estimated Fan Spend</span>
              <span class="pill-badge pill-amber">Retail Bundles</span>
            </div>
            <div class="kpi-value">~₹${Math.round(totalJewels * 1.25).toLocaleString()}</div>
            <span class="kpi-note">Official YouTube app bundle cost</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Gifts &amp; Supporters</span>
              <span class="pill-badge pill-green">Backers</span>
            </div>
            <div class="kpi-value">${totalGiftsComboed.toLocaleString()}</div>
            <span class="kpi-note">from ${donorsCount.toLocaleString()} unique supporter${donorsCount === 1 ? '' : 's'}</span>
          </div>
        `;
      }

      // Aggregate Itemized Gifts
      const giftMap = {};
      jewelsList.forEach(j => {
        const name = j.gift_name || 'Virtual Gift';
        if (!giftMap[name]) {
          giftMap[name] = {
            name: name,
            quantity: 0,
            jewelsTotal: 0,
            icon: getGiftIcon(name)
          };
        }
        giftMap[name].quantity += (j.quantity || 1);
        giftMap[name].jewelsTotal += (j.jewels || 0);
      });

      const aggregatedGifts = Object.values(giftMap).sort((a, b) => b.jewelsTotal - a.jewelsTotal);
      renderGiftsTable(aggregatedGifts);

      // Aggregate Top Gifters Leaderboard
      const donorMap = {};
      jewelsList.forEach(j => {
        const author = j.author || 'Anonymous Supporter';
        if (!donorMap[author]) {
          donorMap[author] = {
            name: author,
            jewelsTotal: 0,
            giftsCount: 0
          };
        }
        donorMap[author].jewelsTotal += (j.jewels || 0);
        donorMap[author].giftsCount += (j.quantity || 1);
      });

      const topGifters = Object.values(donorMap).sort((a, b) => b.jewelsTotal - a.jewelsTotal);
      renderLeaderboard(topGifters);

    } else {
      // ──────────────────────────────────────────────────────────
      // CASE B: 0 Jewels Detected
      // ──────────────────────────────────────────────────────────
      if (formatBadge) {
        formatBadge.style.display = 'inline-block';
        formatBadge.className = 'pill-badge pill-amber';
        formatBadge.textContent = '0 Jewels Detected';
      }
      if (giftsSection) giftsSection.style.display = 'none';
      if (lbSection) lbSection.style.display = 'none';
      if (zeroNotice) zeroNotice.style.display = 'block';

      if (kpiBanner) {
        kpiBanner.innerHTML = `
          <div class="kpi-card highlight">
            <span class="kpi-badge">Jewels Audit Status</span>
            <div class="kpi-amount" style="color: var(--text-primary); font-size: 1.35rem;">Chat Scanned</div>
            <span class="kpi-sub">0 YouTube Jewels or Gifts detected</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Total Jewels</span>
              <span class="pill-badge pill-purple">Vertical Only</span>
            </div>
            <div class="kpi-value" style="color: var(--text-muted);">0</div>
            <span class="kpi-note">0 gifts received</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Rubies Earned</span>
              <span class="pill-badge pill-red">2:1 Ratio</span>
            </div>
            <div class="kpi-value" style="color: var(--text-muted);">0</div>
            <span class="kpi-note">$0.00 USD earned</span>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-title">Net Creator Payout</span>
              <span class="pill-badge pill-green">$0.01/Ruby</span>
            </div>
            <div class="kpi-value" style="color: var(--text-muted);">₹0</div>
            <span class="kpi-note">Vertical &amp; Horizontal live (YPP Virtual Items)</span>
          </div>
        `;
      }
    }

    // Reveal results and smoothly scroll
    showEl('auditResultsContainer');
    const container = document.getElementById('auditResultsContainer');
    if (container) {
      container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderGiftsTable(gifts) {
    const tbody = document.getElementById('resGiftsTableBody');
    if (!tbody) return;

    if (!gifts || gifts.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 20px;">No gift breakdown available.</td></tr>`;
      return;
    }

    tbody.innerHTML = gifts.map(g => {
      const jewelsPerUnit = g.quantity > 0 ? Math.round(g.jewelsTotal / g.quantity) : g.jewelsTotal;
      const viewerSpend = g.jewelsTotal * INR_PER_JEWEL_VIEWER;
      const rubies = g.jewelsTotal / 2;
      const creatorUsd = rubies * 0.01;
      const creatorInr = creatorUsd * usdToInrRate;

      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span class="gift-icon-bubble" style="font-size: 1.3rem;">${g.icon}</span>
              <strong style="color: var(--text-primary); font-size: 0.95rem;">${escapeHtml(g.name)}</strong>
            </div>
          </td>
          <td><strong style="color: var(--text-primary);">${g.quantity.toLocaleString()}</strong></td>
          <td style="font-family: 'JetBrains Mono', monospace; font-size: 0.88rem;">${jewelsPerUnit.toLocaleString()} Jewels</td>
          <td><strong style="color: #8b5cf6;">${g.jewelsTotal.toLocaleString()} Jewels</strong></td>
          <td style="color: var(--text-secondary); font-size: 0.88rem;">~₹${Math.round(viewerSpend).toLocaleString()}</td>
          <td>
            <strong style="color: #10b981;">₹${Math.round(creatorInr).toLocaleString()}</strong>
            <span style="font-size: 0.78rem; color: var(--text-muted); margin-left: 4px;">($${creatorUsd.toFixed(2)})</span>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderLeaderboard(donors) {
    const tbody = document.getElementById('resLeaderboardBody');
    if (!tbody) return;

    if (!donors || donors.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">No supporter data available.</td></tr>`;
      return;
    }

    tbody.innerHTML = donors.slice(0, 15).map((d, index) => {
      const rank = index + 1;
      let medalClass = 'rank-medal-other';
      let medalIcon = `${rank}`;
      if (rank === 1) { medalClass = 'rank-medal-1'; medalIcon = '🥇'; }
      else if (rank === 2) { medalClass = 'rank-medal-2'; medalIcon = '🥈'; }
      else if (rank === 3) { medalClass = 'rank-medal-3'; medalIcon = '🥉'; }

      const rubies = d.jewelsTotal / 2;
      const creatorUsd = rubies * 0.01;
      const creatorInr = creatorUsd * usdToInrRate;

      return `
        <tr>
          <td><span class="rank-medal-badge ${medalClass}">${medalIcon}</span></td>
          <td><strong style="color: var(--text-primary); font-size: 0.95rem;">${escapeHtml(d.name)}</strong></td>
          <td><strong style="color: #8b5cf6;">${d.jewelsTotal.toLocaleString()} Jewels</strong></td>
          <td style="color: var(--text-secondary);">${d.giftsCount.toLocaleString()} gift${d.giftsCount === 1 ? '' : 's'}</td>
          <td>
            <strong style="color: #10b981;">~₹${Math.round(creatorInr).toLocaleString()}</strong>
            <span style="font-size: 0.78rem; color: var(--text-muted); margin-left: 4px;">($${creatorUsd.toFixed(2)})</span>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ─────────────────────────────────────────────
  // 6. Demo Stream Loader
  // ─────────────────────────────────────────────
  function loadDemoStream() {
    const input = document.getElementById('auditStreamUrlInput');
    if (input) input.value = 'https://www.youtube.com/watch?v=demo_vertical_stream';

    hideEl('auditErrorBanner');
    hideEl('auditErrorState');
    hideEl('auditResultsContainer');

    const ticker = document.getElementById('auditStatusTicker');
    const statusMsg = document.getElementById('auditStatusMsg');
    const statusPct = document.getElementById('auditStatusPct');
    const progressBar = document.getElementById('auditProgressBar');
    if (ticker) ticker.style.display = 'block';
    if (statusMsg) statusMsg.textContent = 'Loading realistic YouTube vertical stream sample data...';
    if (statusPct) statusPct.textContent = '85%';
    if (progressBar) progressBar.style.width = '85%';

    setTimeout(() => {
      if (ticker) ticker.style.display = 'none';
      hideEl('auditLoadingState');

      currentAuditData = {
        vid: 'Mortal_BGMI_Live',
        title: '🔴 BGMI Custom Rooms Championship (Vertical Mobile Stream) • YouTube Jewels Special',
        channel: 'Mortal (7.1M Subscribers)',
        thumbnail: 'https://tubemetrix.net/og-image.png',
        data: {
          jewels: [
            { gift_name: 'Aura Farming', author: 'Rohan Sharma', quantity: 1, jewels: 2500, inr_value: 1085.6 },
            { gift_name: 'Samosa', author: 'Simran_Gamer', quantity: 10, jewels: 20, inr_value: 8.7 },
            { gift_name: 'Panipuri', author: 'GamingWithAman', quantity: 15, jewels: 30, inr_value: 13.0 },
            { gift_name: 'Chai toast', author: 'Sneha_07', quantity: 5, jewels: 500, inr_value: 217.1 },
            { gift_name: 'Diya', author: 'Vikram Rathore', quantity: 8, jewels: 800, inr_value: 347.4 },
            { gift_name: 'Guitar', author: 'Pooja_Sharma', quantity: 1, jewels: 1000, inr_value: 434.3 },
            { gift_name: 'Castle', author: 'MegaFan_Rishi', quantity: 1, jewels: 18000, inr_value: 7816.5 },
            { gift_name: 'Seaside', author: 'Vipul_VIP', quantity: 1, jewels: 22500, inr_value: 9770.6 }
          ],
          totals: {
            jewels_count: 45350,
            jewels_inr: 19693.2
          }
        }
      };

      renderAuditResults(currentAuditData);
    }, 600);
  }

  // ─────────────────────────────────────────────
  // 7. Copy Summary & Export CSV
  // ─────────────────────────────────────────────
  async function copyAuditSummary() {
    if (!currentAuditData) return;

    const streamData = currentAuditData.data || {};
    const jewelsList = streamData.jewels || [];
    const totals = streamData.totals || {};

    let totalJewels = 0;
    let giftsCount = 0;
    jewelsList.forEach(j => {
      totalJewels += (j.jewels || 0);
      giftsCount += (j.quantity || 1);
    });
    if (totals?.jewels_count && totals.jewels_count > totalJewels) {
      totalJewels = totals.jewels_count;
    }

    const rubies = totalJewels / 2;
    const usd = rubies * 0.01;
    const inr = usd * usdToInrRate;

    const lines = [
      `TubeMetrix — YouTube Live Stream Audit Report`,
      `Stream Title: ${currentAuditData.title}`,
      `Stream ID   : https://www.youtube.com/watch?v=${currentAuditData.vid}`,
      `Channel     : ${currentAuditData.channel}`,
      `----------------------------------------`
    ];

    if (totalJewels > 0 || jewelsList.length > 0) {
      lines.push(
        `💎 Total Jewels Received: ${totalJewels.toLocaleString()} Jewels`,
        `🔴 Rubies Earned (2:1)  : ${rubies.toLocaleString()} Rubies`,
        `💰 Net Creator Take     : ₹${Math.round(inr).toLocaleString()} INR ($${usd.toFixed(2)} USD)`,
        `🎁 Gifts Comboed Count  : ${giftsCount.toLocaleString()} gifts`
      );
    } else {
      lines.push(
        `💎 Total Jewels Received: 0 Jewels`,
        `🔴 Rubies Earned (2:1)  : 0 Rubies`,
        `💰 Net Creator Take     : ₹0 INR ($0.00 USD)`,
        `ℹ️ Status               : 0 Jewels or Virtual Gifts detected in live replay`
      );
    }

    lines.push(
      `----------------------------------------`,
      `Audited free & instant at https://tubemetrix.net/youtube-jewels-calculator`
    );

    const text = lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      const btnText = document.getElementById('copySummaryBtnText');
      if (btnText) {
        const orig = btnText.textContent;
        btnText.textContent = '✅ Copied to Clipboard!';
        setTimeout(() => { btnText.textContent = orig; }, 2200);
      }
    } catch (e) {
      alert(text);
    }
  }

  function downloadAuditCsv() {
    if (!currentAuditData) return;

    const streamData = currentAuditData.data || {};
    const jewelsList = streamData.jewels || [];

    const headers = ['Gift Name', 'Supporter / Author', 'Quantity Comboed', 'Jewels Total', 'Net Creator INR', 'Net Creator USD'];
    let rows = [];

    if (jewelsList.length > 0) {
      rows = jewelsList.map(j => {
        const rubies = (j.jewels || 0) / 2;
        const usd = rubies * 0.01;
        const inr = usd * usdToInrRate;
        return [
          `"${(j.gift_name || '').replace(/"/g, '""')}"`,
          `"${(j.author || 'Anonymous').replace(/"/g, '""')}"`,
          j.quantity || 1,
          j.jewels || 0,
          Math.round(inr),
          usd.toFixed(2)
        ].join(',');
      });
    } else {
      rows = [
        ['"No Jewels Recorded"', '"-"', 0, 0, 0, '0.00']
      ];
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    triggerDownload(csvContent, `tubemetrix-jewels-audit-${currentAuditData.vid}.csv`);
  }

  function triggerDownload(content, filename) {
    const encodedUri = encodeURI(content);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // ─────────────────────────────────────────────
  // 8. URL Param Check (e.g. ?stream=VID)
  // ─────────────────────────────────────────────
  function checkUrlParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const streamParam = urlParams.get('stream') || urlParams.get('v') || urlParams.get('video_id');
    if (streamParam) {
      const input = document.getElementById('auditStreamUrlInput');
      if (input) {
        input.value = `https://www.youtube.com/watch?v=${streamParam}`;
        executeStreamAudit();
      }
    }
  }

  // ─────────────────────────────────────────────
  // Helper Utilities
  // ─────────────────────────────────────────────
  function extractVideoId(input) {
    if (!input) return null;
    const clean = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
    const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|live\/|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = clean.match(regExp);
    return match ? match[1] : null;
  }

  function getGiftIcon(name) {
    const n = (name || '').toLowerCase().trim();
    if (n.includes('samosa')) return '🥟';
    if (n.includes('panipuri') || n.includes('pani puri')) return '🍲';
    if (n.includes('mango lassi') || n.includes('lassi')) return '🥭';
    if (n.includes('vada pav')) return '🍔';
    if (n.includes('chai toast') || n.includes('chai') || n.includes('latte')) return '☕';
    if (n.includes('spill the tea')) return '🫖';
    if (n.includes('diya')) return '🪔';
    if (n.includes('nimbu mirchi') || n.includes('chili')) return '🌶️';
    if (n.includes('vibe hai')) return '🌈';
    if (n.includes('namaste')) return '🙏';
    if (n.includes('arre yaar')) return '🗣️';
    if (n.includes('kem cho')) return '👋';
    if (n.includes('macha')) return '🤙';
    if (n.includes('bas kar')) return '🛑';
    if (n.includes('bindaas')) return '💃';
    if (n.includes('aiyyo')) return '😲';
    if (n.includes('badhai ho') || n.includes('congratulations')) return '🎊';
    if (n.includes('lucky lifafa')) return '🧧';
    if (n.includes('aura farming')) return '😎';
    if (n.includes('disco')) return '🪩';
    if (n.includes('celebrate')) return '🥳';
    if (n.includes('fireworks')) return '🎆';
    if (n.includes('royal crown')) return '👑';
    if (n.includes('flower crown')) return '💐';
    if (n.includes('mage')) return '🪄';
    if (n.includes('witch hat')) return '🧙‍♀️';
    if (n.includes('witch cat') || n.includes('black cat')) return '🐈‍⬛';
    if (n.includes('maneki neko')) return '🐱';
    if (n.includes('headphones')) return '🎧';
    if (n.includes('saxophone')) return '🎷';
    if (n.includes('gold coin')) return '🪙';
    if (n.includes('jammin')) return '🐱';
    if (n === 'op' || n.includes('fired up') || n.includes('flame')) return '🔥';
    if (n.includes('ggez') || n.includes('gg ')) return '🎮';
    if (n.includes('press f') || n === 'w') return '⌨️';
    if (n.includes('trophy')) return '🏆';
    if (n.includes('soccer')) return '⚽';
    if (n.includes('red card')) return '🟥';
    if (n.includes('wotagei')) return '✨';
    if (n.includes('loot box') || n.includes('mystery gift')) return '🎁';
    if (n.includes('guitar') || n.includes('rock star')) return '🎸';
    if (n.includes('gamer ghost') || n.includes('best boos')) return '👻';
    if (n.includes('skull dance')) return '💀';
    if (n.includes('seaside')) return '🌊';
    if (n.includes('beach dog')) return '🏖️';
    if (n.includes('sand castle') || n.includes('castle')) return '🏰';
    if (n.includes('racing game') || n.includes('sports car')) return '🏎️';
    if (n.includes('happy birthday') || n.includes('cake')) return '🎂';
    if (n.includes('limo')) return '🚘';
    if (n.includes('matsuri') || n.includes('night market') || n.includes('moon festival')) return '🏮';
    if (n.includes('tokyo night')) return '🗼';
    if (n.includes('corgi') || n.includes('husky') || n.includes('hound') || n.includes('shiba') || n.includes('woof')) return '🐶';
    if (n.includes('shimaenaga') || n.includes('pigeon') || n.includes('duckling')) return '🐦';
    if (n.includes('mic')) return '🎤';
    if (n.includes('heart') || n.includes('pepero')) return '💖';
    if (n.includes('shaved ice')) return '🍧';
    if (n.includes('ramen')) return '🍜';
    if (n.includes('donut')) return '🍩';
    if (n.includes('onigiri')) return '🍙';
    if (n.includes('takoyaki')) return '🐙';
    if (n.includes('watermelon')) return '🍉';
    if (n.includes('jack-o')) return '🎃';
    if (n.includes('sushi') || n.includes('hot pot')) return '🍣';
    return '🎁';
  }

  function showError(title, msg) {
    const banner = document.getElementById('auditErrorBanner');
    const msgEl = document.getElementById('auditErrorMessage');
    if (msgEl) msgEl.textContent = msg ? `${title}: ${msg}` : title;
    if (banner) banner.style.display = 'flex';

    setElText('auditErrorTitle', title);
    setElText('auditErrorMsg', msg);
    showEl('auditErrorState');
  }

  function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function showEl(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'block';
  }

  function hideEl(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

})();
