/**
 * TubeMetrix — Server-Verified Google Auth, Weekly Free Quota, Credits & Dodo Payments Engine (v3.0)
 * Zero client-trusted credit/quota state; all sessions, weekly free runs, credit balances
 * & Dodo purchases are enforced server-side via Cloudflare Pages Functions + Cloudflare D1.
 */

(function () {
  'use strict';

  const GOOGLE_CLIENT_ID =
    window.TUBEMETRIX_GOOGLE_CLIENT_ID ||
    '83599777834-drdbj74ur8o1q5isch9avpltjs6a7qj2.apps.googleusercontent.com';

  const GUEST_LIFETIME_LIMIT = 0;
  const FREE_WEEKLY_LIMIT = 3;
  const FREE_LIVE_CHATS_WEEKLY = 15000;
  const FREE_COMMENTS_WEEKLY = 2000;
  const FREE_TRANSCRIPT_WORDS_WEEKLY = 15000;
  const TRANSCRIPT_WORDS_PER_CREDIT = 15000;
  const FREE_CHAT_CHUNK_LIMIT = 5000;
  const CURRENCY_REGION_KEY = 'TubeMetrix_currency_region';

  const PACK_TIER_KEY = 'TubeMetrix_pack_tier';

  const CREDIT_PACK_CATALOG = [
    {
      id: 'credits_10',
      featured: false,
      variants: {
        USD: {
          volume: {
            packId: 'credits_200',
            name: 'Starter Pack',
            ribbon: '',
            credits: 200,
            chatsAllowance: '600k Live Chats or 200k Comments or 200 Earnings Audits',
            symbol: '$',
            amount: '19.99',
            badge: '',
            sub: '$0.10 / credit • Never expires',
            desc: 'Great for regular creators: 600k Live Chats, 200k Comments, or 200 Earnings Audits.',
            extra1: '✓ 1 CR = 3k Live Chats, 1k Comments, or 1 Audit',
            extra2: '✓ 14-Day Cloud Backups &amp; Export Suite',
          },
          mini: {
            packId: 'usd_10',
            name: 'Starter Mini',
            ribbon: '',
            credits: 10,
            chatsAllowance: '30k Live Chats or 10k Comments or 10 Earnings Audits',
            symbol: '$',
            amount: '2.99',
            badge: '',
            sub: '$0.30 / credit • Quick trial pack',
            desc: 'Quick entry pack: 30,000 Live Chats, 10,000 Comments, or 10 Earnings Audits.',
            extra1: '✓ 1 CR = 3k Live Chats, 1k Comments, or 1 Audit',
            extra2: '✓ 14-Day Cloud Backups &amp; Export Suite',
          },
        },
        INR: {
          mini: {
            packId: 'in_10',
            name: 'Starter Mini',
            ribbon: '',
            credits: 10,
            chatsAllowance: '30k Live Chats or 10k Comments or 10 Earnings Audits',
            symbol: '₹',
            amount: '49',
            badge: '',
            sub: '₹4.90 / credit • India UPI &amp; Cards',
            desc: 'Quick entry pack: 30,000 Live Chats, 10,000 Comments, or 10 Earnings Audits.',
            extra1: '✓ 1 CR = 3k Live Chats, 1k Comments, or 1 Audit',
            extra2: '✓ 14-Day Cloud Backups &amp; Export Suite',
          },
          volume: {
            packId: 'in_200',
            name: 'Starter Volume',
            ribbon: '',
            credits: 200,
            chatsAllowance: '600k Live Chats or 200k Comments or 200 Earnings Audits',
            symbol: '₹',
            amount: '799',
            badge: '🇮🇳 SAVE 18%',
            sub: '₹4.00 / credit • Beats ₹499 rate',
            desc: 'Bulk value pack: 6 Lakh Live Chats, 2 Lakh Comments, or 200 Earnings Audits.',
            extra1: '✓ 1 CR = 3k Live Chats, 1k Comments, or 1 Audit',
            extra2: '✓ 14-Day Cloud Backups &amp; Export Suite',
          },
        },
      },
    },
    {
      id: 'credits_30',
      featured: true,
      variants: {
        USD: {
          volume: {
            packId: 'credits_500',
            name: 'Growth Pack',
            ribbon: 'MOST POPULAR',
            credits: 500,
            chatsAllowance: '1.5M Live Chats or 500k Comments or 500 Earnings Audits',
            symbol: '$',
            amount: '29',
            badge: '',
            sub: '$0.058 / credit (Save 42%) • Never expires',
            desc: 'Growth pack: 1.5 Million Live Chats, 500,000 Comments, or 500 Earnings Audits.',
            extra1: '✓ Custom URL Batch &amp; Full Channel History',
            extra2: '✓ 14-Day Cloud Backups &amp; Resume Checkpoints',
          },
          mini: {
            packId: 'usd_30',
            name: 'Creator Mini',
            ribbon: 'POPULAR MINI',
            credits: 30,
            chatsAllowance: '90k Live Chats or 30k Comments or 30 Earnings Audits',
            symbol: '$',
            amount: '6.99',
            badge: '',
            sub: '$0.23 / credit (Save 23%) • Never expires',
            desc: 'Creator mini: 90,000 Live Chats, 30,000 Comments, or 30 Earnings Audits.',
            extra1: '✓ Custom URL Batch &amp; Full Channel History',
            extra2: '✓ 14-Day Cloud Backups &amp; Resume Checkpoints',
          },
        },
        INR: {
          mini: {
            packId: 'in_30',
            name: 'Creator Mini',
            ribbon: 'MOST POPULAR',
            credits: 35,
            chatsAllowance: '105k Live Chats or 35k Comments or 35 Earnings Audits',
            symbol: '₹',
            amount: '149',
            badge: '🇮🇳 SAVE 13%',
            sub: '₹4.26 / credit (30 + 5 Bonus) • UPI &amp; Cards',
            desc: 'Creator bonus value: 1.05 Lakh Live Chats, 35,000 Comments, or 35 Earnings Audits.',
            extra1: '✓ Custom URL Batch &amp; Full Channel History',
            extra2: '✓ 14-Day Cloud Backups &amp; Never Expires',
          },
          volume: {
            packId: 'in_500',
            name: 'Growth Volume',
            ribbon: 'MOST POPULAR',
            credits: 500,
            chatsAllowance: '1.5M Live Chats or 500k Comments or 500 Earnings Audits',
            symbol: '₹',
            amount: '1,299',
            badge: '🇮🇳 SAVE 48%',
            sub: '₹2.60 / credit • Massive Creator Savings',
            desc: 'Growth pack: 15 Lakh Live Chats, 5 Lakh Comments, or 500 Earnings Audits.',
            extra1: '✓ Custom URL Batch &amp; Full Channel History',
            extra2: '✓ 14-Day Cloud Backups &amp; Resume Checkpoints',
          },
        },
      },
    },
    {
      id: 'credits_100',
      featured: false,
      variants: {
        USD: {
          volume: {
            packId: 'credits_1000',
            name: 'Agency Pack',
            ribbon: 'BEST VALUE',
            credits: 1000,
            chatsAllowance: '3M Live Chats or 1M Comments or 1,000 Earnings Audits',
            symbol: '$',
            amount: '49',
            badge: '',
            sub: '$0.049 / credit (Save 51%) • Never expires',
            desc: 'Agency volume: 3 Million Live Chats, 1 Million Comments, or 1,000 Earnings Audits.',
            extra1: '✓ Bulk Parallel Batch Engine &amp; Exports',
            extra2: '✓ 14-Day Cloud Backups &amp; Parallel Batch',
          },
          mini: {
            packId: 'credits_200',
            name: 'Starter Volume',
            ribbon: '6.6× UPGRADE',
            credits: 200,
            chatsAllowance: '600k Live Chats or 200k Comments or 200 Earnings Audits',
            symbol: '$',
            amount: '19.99',
            badge: 'BEST UPGRADE',
            sub: '$0.10 / credit (Save 66% vs Mini)',
            desc: 'Get 200 credits instead of 30 for only $13 more — 600k Live Chats, 200k Comments, or 200 Audits.',
            extra1: '✓ 1 CR = 3k Live Chats, 1k Comments, or 1 Audit',
            extra2: '✓ 14-Day Cloud Backups &amp; All 4 Exports',
          },
        },
        INR: {
          mini: {
            packId: 'in_100',
            name: 'Agency Mini',
            ribbon: '120 CR BONUS',
            credits: 120,
            chatsAllowance: '360k Live Chats or 120k Comments or 120 Earnings Audits',
            symbol: '₹',
            amount: '499',
            badge: '🇮🇳 SAVE 15%',
            sub: '₹4.16 / credit (100 + 20 Bonus) • UPI &amp; Cards',
            desc: 'Power bonus pack: 3.6 Lakh Live Chats, 1.2 Lakh Comments, or 120 Earnings Audits.',
            extra1: '✓ Parallel Batch Engine &amp; All Exports',
            extra2: '✓ 14-Day Cloud Backups &amp; Resume Checkpoints',
          },
          volume: {
            packId: 'in_1000',
            name: 'Agency Volume',
            ribbon: 'BEST VALUE',
            credits: 1000,
            chatsAllowance: '3M Live Chats or 1M Comments or 1,000 Earnings Audits',
            symbol: '₹',
            amount: '1,799',
            badge: '🇮🇳 ₹1.80 / CR',
            sub: '₹1.80 / credit (Save 64%) • Never expires',
            desc: 'Massive 30 Lakh (3M) Live Chats, 10 Lakh Comments, or 1,000 Earnings Audits volume.',
            extra1: '✓ Bulk Parallel Batch Engine &amp; Exports',
            extra2: '✓ 14-Day Cloud Backups &amp; Parallel Batch',
          },
        },
      },
    },
  ];

  function detectDefaultRegion() {
    try {
      const saved = localStorage.getItem(CURRENCY_REGION_KEY);
      if (saved === 'INR' || saved === 'USD') return saved;
    } catch { }
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
    } catch { }
    try {
      const lang = (navigator.language || '').toLowerCase();
      if (lang.endsWith('-in') || lang === 'hi' || lang.startsWith('hi-')) return 'INR';
    } catch { }
    return 'USD';
  }

  let currentPricingRegion = detectDefaultRegion();
  let userOverrodeRegion = false;
  try {
    userOverrodeRegion = Boolean(localStorage.getItem(CURRENCY_REGION_KEY));
  } catch { }

  let currentPackTier = 'volume';
  let userOverrodeTier = false;
  try {
    const savedTier = localStorage.getItem(PACK_TIER_KEY);
    if (savedTier === 'mini' || savedTier === 'volume') {
      currentPackTier = savedTier;
      userOverrodeTier = true;
    } else if (currentPricingRegion === 'INR') {
      currentPackTier = 'mini';
    }
  } catch {
    if (currentPricingRegion === 'INR') currentPackTier = 'mini';
  }

  let regionState = {
    country: null,
    isIndia: null,
    indiaFirstPurchaseEligible: null,
  };

  function getPackDisplayPricing(packSlot, tierOverride = null) {
    const regKey = currentPricingRegion === 'INR' ? 'INR' : 'USD';
    const tierKey = (tierOverride || currentPackTier) === 'mini' ? 'mini' : 'volume';
    const v = packSlot?.variants?.[regKey]?.[tierKey] || packSlot?.variants?.USD?.volume;
    const creditsText = Number(v.credits || 0).toLocaleString('en-US');
    const isIndia = regKey === 'INR';
    return {
      packId: v.packId,
      name: v.name,
      ribbon: v.ribbon || '',
      credits: v.credits,
      creditsHeadline: `💎 ${creditsText} Credits`,
      chatsBulletHtml: `✓ <strong>${creditsText} Credits</strong> (= ${v.chatsAllowance})`,
      desc: v.desc,
      extra1: v.extra1,
      extra2: v.extra2,
      extraFeatures: [v.extra1, v.extra2],
      symbol: v.symbol,
      amount: v.amount,
      strikeAmount: '',
      badge: v.badge || '',
      sub: v.sub,
      cta: `Buy ${creditsText} Credits (${v.symbol}${v.amount}${isIndia ? ' UPI' : ''})`,
    };
  }

  function applyRegionPricing(root = document) {
    const firstSlot = getPackDisplayPricing(CREDIT_PACK_CATALOG[0]);
    const isIndia = currentPricingRegion === 'INR';
    const isMini = currentPackTier === 'mini';
    const minEntry = isIndia
      ? { symbol: '₹', amount: isMini ? '49' : '799', credits: isMini ? 10 : 200 }
      : { symbol: '$', amount: isMini ? '2.99' : '19.99', credits: isMini ? 10 : 200 };
    const bannerLabel = `💎 Buy Credits (From ${firstSlot.symbol}${firstSlot.amount} • ${firstSlot.credits} CR)`;

    root.querySelectorAll('[data-tm-price-target="banner-credits"]').forEach((node) => {
      node.textContent = bannerLabel;
    });

    root.querySelectorAll('[data-tm-price-target="pricing-footnote"]').forEach((node) => {
      node.textContent = isIndia
        ? '1 Credit = 1 Full Stream Audit (Unlimited Super Chats) • 1 Credit = 3,000 Live Chats • 1 Credit = 1,000 Video Comments • India UPI Mini (₹49–₹499) & Bulk Volume (₹799–₹1,799) packs • Never expires.'
        : '1 Credit = 1 Full Stream Audit (Unlimited Super Chats) • 1 Credit = 3,000 Live Chats • 1 Credit = 1,000 Video Comments • Global Volume ($19.99–$49) & Mini ($2.99–$6.99) packs • Never expires.';
    });

    root.querySelectorAll('[data-tm-price-target="modal-sub-default"]').forEach((node) => {
      if (node.dataset.customSub !== 'true') {
        node.textContent = isIndia
          ? `No subscriptions — India UPI prepaid packs from ${minEntry.symbol}${minEntry.amount} (${minEntry.credits} CR). Credits never expire.`
          : `No subscriptions — Global prepaid packs from ${minEntry.symbol}${minEntry.amount} (${minEntry.credits} CR). Credits never expire.`;
      }
    });

    root.querySelectorAll('[data-tm-tier-btn="volume"]').forEach((btn) => {
      btn.textContent = isIndia ? '💎 Volume (₹799–₹1,799)' : '💎 Volume (200–1,000 CR)';
      btn.classList.toggle('active', currentPackTier === 'volume');
    });
    root.querySelectorAll('[data-tm-tier-btn="mini"]').forEach((btn) => {
      btn.textContent = isIndia ? '⚡ Mini (₹49–₹499)' : '⚡ Mini ($2.99–$6.99)';
      btn.classList.toggle('active', currentPackTier === 'mini');
    });

    CREDIT_PACK_CATALOG.forEach((pack) => {
      const p = getPackDisplayPricing(pack);
      root.querySelectorAll(`[data-tm-pack-name="${pack.id}"]`).forEach((n) => {
        n.textContent = p.name;
      });
      root.querySelectorAll(`[data-tm-pack-ribbon="${pack.id}"]`).forEach((n) => {
        n.textContent = p.ribbon;
        n.style.display = p.ribbon ? 'block' : 'none';
      });
      root.querySelectorAll(`[data-tm-pack-credits="${pack.id}"]`).forEach((n) => {
        n.textContent = p.creditsHeadline;
      });
      root.querySelectorAll(`[data-tm-pack-chats-bullet="${pack.id}"]`).forEach((n) => {
        n.innerHTML = p.chatsBulletHtml;
      });
      root.querySelectorAll(`[data-tm-pack-extra1="${pack.id}"]`).forEach((n) => {
        n.innerHTML = p.extra1;
      });
      root.querySelectorAll(`[data-tm-pack-extra2="${pack.id}"]`).forEach((n) => {
        n.innerHTML = p.extra2;
      });
      root.querySelectorAll(`[data-tm-pack-desc="${pack.id}"]`).forEach((n) => {
        n.innerHTML = p.desc;
      });
      root.querySelectorAll(`[data-tm-pack-symbol="${pack.id}"]`).forEach((n) => {
        n.textContent = p.symbol;
      });
      root.querySelectorAll(`[data-tm-pack-amount="${pack.id}"]`).forEach((n) => {
        n.textContent = p.amount;
      });
      root.querySelectorAll(`[data-tm-pack-strike="${pack.id}"]`).forEach((n) => {
        n.textContent = p.strikeAmount;
        n.style.display = p.strikeAmount ? 'inline-block' : 'none';
      });
      root.querySelectorAll(`[data-tm-pack-badge="${pack.id}"]`).forEach((n) => {
        n.textContent = p.badge;
        n.style.display = p.badge ? 'inline-flex' : 'none';
      });
      root.querySelectorAll(`[data-tm-pack-sub="${pack.id}"]`).forEach((n) => {
        n.innerHTML = p.sub;
      });
      root.querySelectorAll(`[data-tm-pack-cta="${pack.id}"]`).forEach((n) => {
        n.textContent = p.cta;
        n.dataset.resolvedPack = p.packId;
      });
    });

    root.querySelectorAll('[data-tm-promo-banner]').forEach((node) => {
      if (!isIndia) {
        node.style.display = 'none';
        return;
      }
      node.style.display = 'block';
      node.className = 'tm-india-promo-banner is-active';
      node.innerHTML = isMini
        ? '🇮🇳 <strong>India UPI Mini Packs (10–120 Credits):</strong> Instant UPI from <strong>₹49</strong> (1 CR = 1 Audit, 3k Chats, or 1k Comments) — or switch to <strong>💎 Volume (₹799–₹1,799)</strong> above!'
        : '🇮🇳 <strong>India UPI Volume Packs (200–1,000 Credits):</strong> Massive bulk savings from <strong>₹1.80 / credit</strong> (1 CR = 1 Audit, 3k Chats, or 1k Comments) — or switch to <strong>⚡ Mini (₹49–₹499)</strong> above!';
    });

    root.querySelectorAll('[data-tm-region-btn]').forEach((btn) => {
      const r = btn.getAttribute('data-tm-region-btn');
      btn.classList.toggle('active', r === currentPricingRegion);
    });

    root.querySelectorAll('[data-tm-mini-cta]').forEach((btn) => {
      btn.textContent = isIndia ? '⚡ Buy 10 Credits (₹49 UPI)' : '⚡ Buy 10 Credits ($2.99)';
      btn.dataset.resolvedPack = isIndia ? 'in_10' : 'usd_10';
    });

    root.querySelectorAll('[data-tm-mini-copy]').forEach((node) => {
      node.innerHTML = isIndia
        ? '<strong>Quick Entry Pack: ₹49 for 10 Credits (India UPI &amp; Cards)</strong> — 30,000 Live Chats, or 10,000 Comments, or 10 Earnings Audits. Never expires.'
        : '<strong>Quick Entry Pack: $2.99 for 10 Credits (India UPI: ₹49)</strong> — 30,000 Live Chats, or 10,000 Comments, or 10 Earnings Audits. Never expires.';
    });
  }

  function setPricingRegion(region) {
    currentPricingRegion = region === 'INR' ? 'INR' : 'USD';
    userOverrodeRegion = true;
    if (!userOverrodeTier) {
      currentPackTier = currentPricingRegion === 'INR' ? 'mini' : 'volume';
    }
    try {
      localStorage.setItem(CURRENCY_REGION_KEY, currentPricingRegion);
    } catch { }
    applyRegionPricing(document);
  }

  function setPackTier(tier) {
    currentPackTier = tier === 'mini' ? 'mini' : 'volume';
    userOverrodeTier = true;
    try {
      localStorage.setItem(PACK_TIER_KEY, currentPackTier);
    } catch { }
    applyRegionPricing(document);
  }

  const LEGACY_KEYS = [
    'TubeMetrix_auth_user',
    'TubeMetrix_auth_token',
    'TubeMetrix_usage_quota',
  ];

  let currentUser = null;
  let quotaState = {
    period: 'lifetime',
    week: '',
    guestUsed: 0,
    userUsed: 0,
    guestLimit: GUEST_LIFETIME_LIMIT,
    freeLimit: FREE_WEEKLY_LIMIT,
    chatsUsed: 0,
    chatsLimit: FREE_LIVE_CHATS_WEEKLY,
    chatsRemaining: 0,
    commentsUsed: 0,
    commentsLimit: FREE_COMMENTS_WEEKLY,
    commentsRemaining: 0,
    transcriptUsed: 0,
    transcriptLimit: FREE_TRANSCRIPT_WORDS_WEEKLY,
    transcriptRemaining: 0,
  };
  let pendingGuestExhaustedPrompt = false;
  let paymentMeta = {
    provider: 'dodo',
    configured: false,
  };
  let lastRunAuth = null;
  let currentRenderToken = null;
  let currentRenderTokenExp = 0;
  let currentPublicToken = null;
  let currentPublicTokenExp = 0;
  let sessionReady = false;
  let sessionSyncPromise = null;
  let pendingCheckoutPack = null;

  function decodeTicketExpMs(tok) {
    if (!tok || typeof tok !== 'string') return 0;
    const parts = tok.split('.');
    if (parts.length !== 2) return 0;
    try {
      let b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const obj = JSON.parse(atob(b64));
      return Number(obj?.exp || 0) * 1000;
    } catch {
      return Date.now() + 300000;
    }
  }

  function storeRenderTicket(tok, scope = 'extract') {
    if (!tok || typeof tok !== 'string') return;
    const expMs = decodeTicketExpMs(tok);
    if (scope === 'public') {
      currentPublicToken = tok;
      currentPublicTokenExp = expMs;
    } else {
      currentRenderToken = tok;
      currentRenderTokenExp = expMs;
    }
  }

  function getValidExtractToken() {
    if (!currentRenderToken) return null;
    if (currentRenderTokenExp && Date.now() > currentRenderTokenExp - 15000) {
      currentRenderToken = null;
      currentRenderTokenExp = 0;
      return null;
    }
    return currentRenderToken;
  }

  async function ensurePublicRenderToken(forceRefresh = false) {
    const extractTok = getValidExtractToken();
    if (extractTok) return extractTok;
    if (!forceRefresh && currentPublicToken && Date.now() < currentPublicTokenExp - 15000) {
      return currentPublicToken;
    }
    try {
      const resp = await fetch('/api/quota/public-token', {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.renderToken) {
          storeRenderTicket(data.renderToken, 'public');
          return data.renderToken;
        }
      }
    } catch { }
    return null;
  }

  async function getRenderHeaders(scope = 'extract', extra = {}) {
    let tok = getValidExtractToken();
    if (!tok && scope === 'public') {
      tok = await ensurePublicRenderToken(false);
    }
    const headers = { 'Content-Type': 'application/json', ...extra };
    if (tok) headers['X-TubeMetrix-Token'] = tok;
    return headers;
  }

  function purgeLegacyStorage() {
    try {
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch { }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function apiRequest(path, options = {}) {
    const resp = await fetch(path, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    let data = {};
    try {
      data = await resp.json();
    } catch {
      data = {};
    }
    return { ok: resp.ok, status: resp.status, data };
  }

  let prevBroadcastUserId = null;

  function applyServerState(payload) {
    if (!payload || typeof payload !== 'object') return;
    const prevUid = currentUser?.id || null;
    if ('user' in payload) {
      currentUser = payload.user || null;
      if (currentUser) {
        pendingGuestExhaustedPrompt = false;
      }
    }
    const nextUid = currentUser?.id || null;
    if (!nextUid) {
      currentRenderToken = null;
      currentRenderTokenExp = 0;
    }
    const userChanged = prevUid !== nextUid || prevBroadcastUserId !== nextUid;
    prevBroadcastUserId = nextUid;
    if (payload.quota && typeof payload.quota === 'object') {
      quotaState = {
        ...quotaState,
        ...payload.quota,
      };
    }
    if (payload.region && typeof payload.region === 'object') {
      regionState = {
        ...regionState,
        ...payload.region,
      };
      if (!userOverrodeRegion && regionState.country && regionState.country !== 'XX') {
        currentPricingRegion = regionState.isIndia ? 'INR' : 'USD';
        if (!userOverrodeTier) {
          currentPackTier = currentPricingRegion === 'INR' ? 'mini' : 'volume';
        }
      }
    }
    if (payload.payments && typeof payload.payments === 'object') {
      paymentMeta = {
        ...paymentMeta,
        ...payload.payments,
      };
    }
    applyRegionPricing(document);
    renderAuthNav();
    try {
      window.dispatchEvent(
        new CustomEvent('tubemetrix:auth-updated', {
          detail: {
            user: currentUser ? { ...currentUser } : null,
            prevUserId: prevUid,
            userChanged,
            quota: { ...quotaState },
            creditsBalance: currentUser ? Math.max(0, Number(currentUser.creditsBalance || 0)) : 0,
          },
        })
      );
    } catch { }
  }

  async function syncFromServer() {
    if (sessionSyncPromise) return sessionSyncPromise;
    sessionSyncPromise = (async () => {
      try {
        const res = await apiRequest('/api/auth/me', { method: 'GET' });
        if (res.ok) {
          applyServerState(res.data);
        }
      } catch (e) {
        console.warn('Session sync warning:', e);
      } finally {
        sessionReady = true;
        sessionSyncPromise = null;
      }
    })();
    return sessionSyncPromise;
  }

  // ── Handle Post-Checkout Return (?tm_checkout=return) ──
  async function handleCheckoutReturnIfNeeded() {
    const url = new URL(window.location.href);
    if (url.searchParams.get('tm_checkout') !== 'return') return;

    const paymentId = url.searchParams.get('payment_id') || '';
    const sessionId = url.searchParams.get('session_id') || '';
    const packId = url.searchParams.get('pack') || url.searchParams.get('plan') || '';

    ['tm_checkout', 'payment_id', 'subscription_id', 'session_id', 'status', 'plan', 'pack', 'email'].forEach(
      (p) => url.searchParams.delete(p)
    );
    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);

    showAuthToast('Verifying your credit purchase with Dodo Payments...');
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await apiRequest('/api/checkout/verify', {
          method: 'POST',
          body: JSON.stringify({ paymentId, sessionId, packId }),
        });
        if (res.ok && res.data?.verified) {
          applyServerState({ user: res.data.user, region: res.data.region });
          const added = res.data.creditsAdded || 0;
          const bal = res.data.user?.creditsBalance || 0;
          showAuthToast(
            added > 0
              ? `💎 +${added} Credits added! Balance: ${bal} Credits`
              : `💎 Payment confirmed! Balance: ${bal} Credits`
          );
          return;
        }
      } catch { }
      await new Promise((r) => setTimeout(r, 1800));
    }

    await syncFromServer();
    if (currentUser?.creditsBalance > 0) {
      showAuthToast(`💎 Credits synced! Available Balance: ${currentUser.creditsBalance} Credits`);
    } else {
      showAuthToast('Payment received — credits apply automatically once confirmed by Dodo webhook.');
    }
  }

  // ── Google Credential Callback ──
  window.handleGoogleCredentialResponse = async function (response) {
    if (!response || !response.credential) return;
    try {
      const res = await apiRequest('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential: response.credential }),
      });

      if (!res.ok || !res.data?.ok) {
        showAuthToast(res.data?.error || 'Google Sign-In verification failed. Please try again.');
        return;
      }

      applyServerState(res.data);
      closeAuthModal();

      if (pendingCheckoutPack) {
        const packToLaunch = pendingCheckoutPack;
        pendingCheckoutPack = null;
        openCreditsModal();
        await startDodoCheckout(packToLaunch);
        return;
      }

      closeCreditsModal();
      const firstName = res.data.user?.givenName || 'Creator';
      const credits = Number(res.data.user?.creditsBalance || 0);
      const statusMsg =
        credits > 0
          ? `${credits} Credits Ready 💎`
          : '15k Chats • 2k Comments • 3 Audits / Wk Free';
      showAuthToast(`Welcome back, ${firstName}! (${statusMsg})`);
    } catch {
      showAuthToast('Unable to reach auth server. Please check connection and retry.');
    }
  };

  function initGoogleIdentity() {
    if (typeof google === 'undefined' || !google.accounts || !google.accounts.id) {
      setTimeout(initGoogleIdentity, 250);
      return;
    }

    try {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: window.handleGoogleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true,
      });

      if (!currentUser && GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.startsWith('YOUR_GOOGLE')) {
        google.accounts.id.prompt(() => { });
      }
    } catch (err) {
      console.warn('Google Identity Init Notice:', err);
    }
  }

  function renderAuthNav() {
    try {
      const legacyBtn = document.getElementById('tmNavMaintenanceBtn');
      if (legacyBtn) legacyBtn.remove();
      document.querySelectorAll('.tm-nav-maintenance-btn').forEach(el => el.remove());
    } catch { }

    const container = document.getElementById('authNavContainer');
    if (!container) return;

    if (!currentUser) {
      container.innerHTML = `
        <div class="auth-guest-group">
          <button class="btn-nav-backups is-locked" id="navBackupsBtn" type="button" title="14-Day Cloud Backups &amp; Recovery" aria-label="14-Day Cloud Backups">
            <svg class="nav-backups-cloud-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/>
            </svg>
            <span class="nav-backups-text">Backups</span>
          </button>
          <span class="guest-quota-pill" title="Sign in with Google for 15k Live Chats + 2k Comments + 15k Transcript Words every week">Free Weekly Quota</span>
          <button class="btn-auth-signin" id="navSignInBtn" type="button" title="Sign in with Google">
            <svg class="google-icon" viewBox="0 0 24 24" width="16" height="16">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Sign In</span>
          </button>
        </div>
      `;

      const guestBackupsBtn = document.getElementById('navBackupsBtn');
      if (guestBackupsBtn) {
        guestBackupsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.TubeMetrixBackups?.openBackupsModal) {
            window.TubeMetrixBackups.openBackupsModal();
          } else {
            openAuthModal(
              'Sign in with Google and purchase any Credit Pack to unlock 14-Day Cloud Backups, All-Formats ZIP Bundles & Power-Cut Resume.'
            );
          }
        });
      }

      const signInBtn = document.getElementById('navSignInBtn');
      if (signInBtn) {
        signInBtn.addEventListener('click', () => {
          pendingCheckoutPack = null;
          openAuthModal(
            'Sign in with Google for 15,000 Live Chats, 2,000 Comments & 15,000 Transcript Words free every week (plus never-expiring credits).'
          );
        });
      }
    } else {
      const credits = Math.max(0, Number(currentUser.creditsBalance || 0));
      const used = Number(quotaState.userUsed || 0);
      const chatsLeft = getFreeLiveChatsRemaining();
      const commentsLeft = getFreeCommentsRemaining();
      const transcriptLeft = getFreeTranscriptWordsRemaining();
      const auditsLeft = Math.max(0, FREE_WEEKLY_LIMIT - used);
      const chatsPct = Math.min(100, Math.round(((FREE_LIVE_CHATS_WEEKLY - chatsLeft) / FREE_LIVE_CHATS_WEEKLY) * 100));
      const commPct = Math.min(100, Math.round(((FREE_COMMENTS_WEEKLY - commentsLeft) / FREE_COMMENTS_WEEKLY) * 100));
      const trPct = Math.min(100, Math.round(((FREE_TRANSCRIPT_WORDS_WEEKLY - transcriptLeft) / FREE_TRANSCRIPT_WORDS_WEEKLY) * 100));
      const safeName = escapeHtml(currentUser.name || 'Creator');
      const safeEmail = escapeHtml(currentUser.email || '');
      const rawAvatar =
        currentUser.picture ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || 'Creator')}&background=ff0033&color=fff&rounded=true`;
      const safeAvatar = escapeHtml(rawAvatar);

      const hasCloudBackup = Boolean(
        currentUser.isPremiumBackupEligible ||
        Number(currentUser.totalPurchasedCredits || 0) > 0 ||
        credits > 0
      );

      container.innerHTML = `
        <div class="user-profile-menu" id="userProfileMenu">
          <button class="btn-nav-backups ${hasCloudBackup ? '' : 'is-locked'}" id="navBackupsBtn" type="button" title="14-Day Cloud Backups & Recovery" aria-label="14-Day Cloud Backups">
            <svg class="nav-backups-cloud-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/>
            </svg>
            <span class="nav-backups-text">Backups</span>
          </button>
          <button class="user-avatar-btn ${credits > 0 ? 'has-credits' : 'no-credits'}" id="userAvatarBtn" type="button" aria-label="Open User Menu" title="Account & Credits (${credits} CR)">
            <img src="${safeAvatar}" alt="${safeName}" class="user-avatar-img">
            <span class="user-credit-chip ${credits > 0 ? 'chip-active' : 'chip-empty'}">
              <span class="user-credit-gem" aria-hidden="true">💎</span>
              <span class="user-tier-badge ${credits > 0 ? 'badge-pro' : 'badge-free'}" id="navCreditBadge">${credits} CR</span>
            </span>
            <svg class="user-menu-caret" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>

          <div class="user-dropdown-card" id="userDropdownCard" style="display: none;">
            <div class="user-dropdown-header">
              <img src="${safeAvatar}" alt="${safeName}" class="dropdown-avatar-img">
              <div class="dropdown-user-info">
                <span class="user-display-name">${safeName}</span>
                <span class="user-display-email">${safeEmail}</span>
              </div>
            </div>

            <div class="dropdown-tier-status">
              <div class="tier-status-top">
                <span class="tier-label">Credit Balance:</span>
                <span class="tier-val ${credits > 0 ? 'text-gold' : 'text-cyan'}">💎 ${credits} Credits</span>
              </div>
              <div class="tier-breakdown-sub">
                ${credits > 0 ? `${(credits * 3000).toLocaleString()} Chats, ${(credits * 1000).toLocaleString()} Comments, or ${(credits * TRANSCRIPT_WORDS_PER_CREDIT).toLocaleString()} Transcript Words` : '0 Chats &bull; 0 Comments &bull; 0 Words'}
              </div>
            </div>

            <div class="user-quota-box">
              <div class="quota-row">
                <span>Free Live Chats/wk:</span>
                <strong>${chatsLeft.toLocaleString()} / 15,000 left</strong>
              </div>
              <div class="quota-bar-track" style="margin-bottom: 6px;">
                <div class="quota-bar-fill" style="width: ${chatsPct}%;"></div>
              </div>
              <div class="quota-row">
                <span>Free Comments/wk:</span>
                <strong>${commentsLeft.toLocaleString()} / 2,000 left</strong>
              </div>
              <div class="quota-bar-track" style="margin-bottom: 6px;">
                <div class="quota-bar-fill" style="width: ${commPct}%;"></div>
              </div>
              <div class="quota-row">
                <span>Free Transcripts/wk:</span>
                <strong>${transcriptLeft.toLocaleString()} / 15,000 words</strong>
              </div>
              <div class="quota-bar-track" style="margin-bottom: 6px;">
                <div class="quota-bar-fill" style="width: ${trPct}%;"></div>
              </div>
              <div class="quota-row" style="font-size: 0.72rem; opacity: 0.85;">
                <span>Earnings Audits/wk:</span>
                <strong>${auditsLeft} / ${FREE_WEEKLY_LIMIT} left</strong>
              </div>
            </div>

            <button class="btn-dropdown-backups" id="dropdownBackupsBtn" type="button">
              <span>☁️ 14-Day Cloud Backups</span>
              <span>${hasCloudBackup ? 'Open' : '🔒'}</span>
            </button>

            <button class="btn-upgrade-pro-menu" id="dropdownBuyCreditsBtn" type="button">
              <span>💎 Buy Credit Packs</span>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>

            <div class="dropdown-divider"></div>

            <button class="btn-dropdown-signout" id="dropdownSignOutBtn" type="button">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      `;

      const navBackupsBtn = document.getElementById('navBackupsBtn');
      if (navBackupsBtn) {
        navBackupsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          window.TubeMetrixBackups?.openBackupsModal?.();
        });
      }

      const dropdownBackupsBtn = document.getElementById('dropdownBackupsBtn');
      if (dropdownBackupsBtn) {
        dropdownBackupsBtn.addEventListener('click', () => {
          dropdownCard.style.display = 'none';
          window.TubeMetrixBackups?.openBackupsModal?.();
        });
      }

      const avatarBtn = document.getElementById('userAvatarBtn');
      const dropdownCard = document.getElementById('userDropdownCard');
      if (avatarBtn && dropdownCard) {
        function positionDropdown() {
          const vw = window.innerWidth || document.documentElement.clientWidth;
          if (vw <= 768) {
            dropdownCard.style.left = '0px';
            dropdownCard.style.right = 'auto';
            return;
          }
          dropdownCard.style.right = '0px';
          dropdownCard.style.left = 'auto';
          const r = dropdownCard.getBoundingClientRect();
          if (r.left < 8) {
            dropdownCard.style.left = '0px';
            dropdownCard.style.right = 'auto';
          }
        }

        avatarBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const isShown = dropdownCard.style.display === 'block';
          if (!isShown) {
            positionDropdown();
            dropdownCard.style.display = 'block';
            requestAnimationFrame(positionDropdown);
          } else {
            dropdownCard.style.display = 'none';
          }
        });

        window.addEventListener('resize', () => {
          if (dropdownCard.style.display === 'block') {
            positionDropdown();
          }
        });

        document.addEventListener('click', () => {
          dropdownCard.style.display = 'none';
        });

        dropdownCard.addEventListener('click', (e) => {
          e.stopPropagation();
        });
      }

      const buyBtn = document.getElementById('dropdownBuyCreditsBtn');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          dropdownCard.style.display = 'none';
          openCreditsModal();
        });
      }

      const signOutBtn = document.getElementById('dropdownSignOutBtn');
      if (signOutBtn) {
        signOutBtn.addEventListener('click', async () => {
          await signOutUser();
          showAuthToast('Signed out successfully.');
        });
      }
    }

    updateFeatureLocks();
  }

  async function signOutUser() {
    await clearAllCheckpoints();
    try {
      sessionStorage.removeItem('tm_pending_cloud_restore_v1');
    } catch { }
    try {
      const res = await apiRequest('/api/auth/logout', { method: 'POST', body: '{}' });
      if (res.ok) {
        applyServerState(res.data);
        return;
      }
    } catch { }
    currentUser = null;
    applyServerState({ user: null });
  }

  // ── Auth Modal (Google Sign-In Only) ──
  function openAuthModal(subtitle = null) {
    let backdrop = document.getElementById('tmAuthModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'tmAuthModalBackdrop';
      backdrop.className = 'tm-modal-backdrop';
      document.body.appendChild(backdrop);
    }

    const defaultSub =
      "Sign in with Google to get 15,000 Live Chats + 2,000 Comments + 15,000 Transcript Words + 3 Earnings Audits free every week (resets Monday)!";

    backdrop.innerHTML = `
      <div class="tm-modal-card">
        <button class="tm-modal-close" id="closeAuthModalBtn" type="button">&times;</button>
        <div class="tm-modal-header">
          <div class="tm-brand-pill">TubeMetrix Auth</div>
          <h2 class="tm-modal-title">Sign in to TubeMetrix</h2>
          <p class="tm-modal-subtitle">${escapeHtml(subtitle || defaultSub)}</p>
        </div>

        <div class="tm-benefits-list">
          <div class="benefit-item">
            <span class="benefit-icon">🎁</span>
            <span class="benefit-text"><strong>15k Live Chats + 2k Comments + 15k Transcript Words / Week</strong> (Plus 3 Earnings Audits/wk • resets Monday)</span>
          </div>
          <div class="benefit-item">
            <span class="benefit-icon">💎</span>
            <span class="benefit-text"><strong>Prepaid Credit Packs</strong> — Pay-as-you-go volume packs, never expire</span>
          </div>
          <div class="benefit-item">
            <span class="benefit-icon">${currentPricingRegion === 'INR' ? '🇮🇳' : '🌍'}</span>
            <span class="benefit-text">${currentPricingRegion === 'INR' ? '<strong>India UPI Mini &amp; Volume Packs</strong> — From ₹49 (10 CR) to ₹1,799 (1,000 CR)' : '<strong>Global Mini &amp; Volume Packs</strong> — Mini from $2.99 &bull; Bulk up to 3M chats / 1M comments ($49)'}</span>
          </div>
        </div>

        <div class="google-button-wrapper" id="modalGoogleBtnWrap">
          <button class="btn-google-action" id="triggerGoogleSignInBtn" type="button">
            <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        <div class="tm-modal-footer">
          <span>By continuing, you agree to TubeMetrix <a href="/terms" style="color:inherit;text-decoration:underline;">Terms</a> &amp; <a href="/privacy" style="color:inherit;text-decoration:underline;">Privacy Policy</a>.</span>
        </div>
      </div>
    `;

    backdrop.style.display = 'flex';

    document.getElementById('closeAuthModalBtn').onclick = () => {
      pendingCheckoutPack = null;
      closeAuthModal();
    };
    backdrop.onclick = (e) => {
      if (e.target === backdrop) {
        pendingCheckoutPack = null;
        closeAuthModal();
      }
    };

    const googleBtnWrap = document.getElementById('modalGoogleBtnWrap');
    if (googleBtnWrap && typeof google !== 'undefined' && google.accounts && google.accounts.id) {
      try {
        google.accounts.id.renderButton(googleBtnWrap, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: 320,
        });
      } catch (e) {
        console.warn('Could not render official Google button:', e);
      }
    } else {
      const googleBtn = document.getElementById('triggerGoogleSignInBtn');
      if (googleBtn) {
        googleBtn.onclick = () => {
          if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
            google.accounts.id.prompt();
          } else {
            showAuthToast('Connecting to Google Sign-In... Please allow third-party sign-in prompts.');
          }
        };
      }
    }
  }

  function closeAuthModal() {
    const backdrop = document.getElementById('tmAuthModalBackdrop');
    if (backdrop) backdrop.style.display = 'none';
  }

  function setCheckoutStatus(message, isError = false) {
    const box = document.getElementById('tmCheckoutStatus');
    if (!box) return;
    if (!message) {
      box.style.display = 'none';
      box.textContent = '';
      return;
    }
    box.style.display = 'block';
    box.className = `tm-checkout-status ${isError ? 'is-error' : 'is-info'}`;
    box.textContent = message;
  }

  const EXPLICIT_CHECKOUT_PACKS = new Set([
    'usd_10',
    'usd_30',
    'credits_200',
    'credits_500',
    'credits_1000',
    'in_10',
    'in_30',
    'in_100',
    'in_200',
    'in_500',
    'in_1000',
  ]);

  async function startDodoCheckout(packId) {
    if (!currentUser) {
      pendingCheckoutPack = packId;
      closeCreditsModal();
      openAuthModal(
        'Sign in with Google first so your purchased credits are linked safely to your account — checkout opens automatically right after.'
      );
      return;
    }

    if (regionState.country !== null) {
      const serverMarket = regionState.isIndia ? 'INR' : 'USD';
      if (currentPricingRegion !== serverMarket) {
        setPricingRegion(serverMarket);
        openCreditsModal();
        setCheckoutStatus(
          regionState.isIndia
            ? '🇮🇳 Switched to India INR pricing (₹49–₹1,799 via UPI) matching your IP billing region. Click Buy again to continue.'
            : '🌍 Switched to Global USD pricing ($2.99–$49) matching your IP billing region. Click Buy again to continue.',
          false
        );
        return;
      }
    }

    let resolvedPackId = packId;
    if (!EXPLICIT_CHECKOUT_PACKS.has(packId)) {
      const slotMatch = CREDIT_PACK_CATALOG.find((p) => p.id === packId);
      if (slotMatch) {
        resolvedPackId = getPackDisplayPricing(slotMatch).packId;
      }
    }

    const buttons = document.querySelectorAll('.btn-checkout-plan[data-pack]');
    const targetBtn =
      document.querySelector(`.btn-checkout-plan[data-resolved-pack="${resolvedPackId}"]`) ||
      document.querySelector(`.btn-checkout-plan[data-pack="${packId}"]`);
    const origText = targetBtn ? targetBtn.textContent : '';

    buttons.forEach((b) => {
      b.disabled = true;
    });
    if (targetBtn) {
      targetBtn.textContent = 'Opening Secure Checkout...';
    }
    setCheckoutStatus('');

    try {
      const res = await apiRequest('/api/checkout/create', {
        method: 'POST',
        body: JSON.stringify({
          packId: resolvedPackId,
          returnPath: window.location.pathname || '/',
        }),
      });

      if (res.ok && res.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
        return;
      }

      if (res.status === 401 || res.data?.error === 'auth_required') {
        pendingCheckoutPack = packId;
        closeCreditsModal();
        openAuthModal('Please sign in with Google to continue to checkout.');
        return;
      }

      if (res.status === 503 || res.data?.setupRequired) {
        setCheckoutStatus(
          'Checkout is temporarily unavailable. Please try again in a few moments or contact support@tubemetrix.net.',
          true
        );
      } else {
        setCheckoutStatus(res.data?.error || 'Could not start checkout. Please try again.', true);
      }
    } catch {
      setCheckoutStatus('Network error reaching payment server. Please retry.', true);
    } finally {
      buttons.forEach((b) => {
        b.disabled = false;
      });
      if (targetBtn && origText) {
        targetBtn.textContent = origText;
      }
    }
  }

  // ── Credits Purchase Modal ──
  function openCreditsModal(customSubtitle = null, options = {}) {
    if (options?.neededCredits > 100 && !userOverrodeTier) {
      currentPackTier = 'volume';
    }

    let backdrop = document.getElementById('tmProModalBackdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'tmProModalBackdrop';
      backdrop.className = 'tm-modal-backdrop';
      document.body.appendChild(backdrop);
    }

    const currentBal = currentUser ? Math.max(0, Number(currentUser.creditsBalance || 0)) : 0;
    const isIndia = currentPricingRegion === 'INR';
    const defaultSub = isIndia
      ? 'No subscriptions — India UPI Mini (₹49–₹499) & Volume (₹799–₹1,799) packs. Credits never expire.'
      : 'No subscriptions — Global Volume ($19.99–$49) & Mini ($2.99–$6.99) packs. Credits never expire.';

    const cardsHtml = CREDIT_PACK_CATALOG.map((pack) => {
      const p = getPackDisplayPricing(pack);
      return `
        <div class="pricing-card ${pack.featured ? 'card-featured' : ''}">
          <div class="featured-ribbon" data-tm-pack-ribbon="${pack.id}" style="display:${p.ribbon ? 'block' : 'none'};">${p.ribbon}</div>
          <div class="pricing-card-top">
            <div class="pricing-plan-name" data-tm-pack-name="${pack.id}">${p.name}</div>
            <span class="tm-pack-discount-badge" data-tm-pack-badge="${pack.id}" style="display:${p.badge ? 'inline-flex' : 'none'};">${p.badge}</span>
          </div>
          <div class="pricing-credits-headline" data-tm-pack-credits="${pack.id}">${p.creditsHeadline}</div>
          <div class="pricing-price">
            <span class="price-strike" data-tm-pack-strike="${pack.id}" style="display:${p.strikeAmount ? 'inline-block' : 'none'};">${p.strikeAmount}</span>
            <span class="price-symbol" data-tm-pack-symbol="${pack.id}">${p.symbol}</span><span class="price-amount" data-tm-pack-amount="${pack.id}">${p.amount}</span>
            <span class="price-period">/ one-time</span>
            <span class="price-inr" data-tm-pack-sub="${pack.id}">${p.sub}</span>
          </div>
          <p class="pricing-desc" data-tm-pack-desc="${pack.id}">${p.desc}</p>
          <ul class="pricing-features">
            <li data-tm-pack-chats-bullet="${pack.id}">${p.chatsBulletHtml}</li>
            <li data-tm-pack-extra1="${pack.id}">${p.extra1}</li>
            <li data-tm-pack-extra2="${pack.id}">${p.extra2}</li>
          </ul>
          <button class="btn-checkout-plan ${pack.featured ? 'btn-checkout-featured' : ''}" data-pack="${pack.id}" data-resolved-pack="${p.packId}" data-tm-pack-cta="${pack.id}" type="button">${p.cta}</button>
        </div>
      `;
    }).join('');

    backdrop.innerHTML = `
      <div class="tm-modal-card tm-credits-modal-card">
        <button class="tm-modal-close" id="closeProModalBtn" type="button">&times;</button>
        <div class="tm-modal-header">
          <div class="tm-pro-pill">💎 PREPAID CREDITS • ${currentUser ? `BALANCE: ${currentBal} CREDITS` : 'PAY AS YOU GO'}</div>
          <h2 class="tm-modal-title">Buy Never-Expiring Credit Packs</h2>
          <p class="tm-modal-subtitle" data-tm-price-target="modal-sub-default" data-custom-sub="${customSubtitle ? 'true' : 'false'}">${escapeHtml(customSubtitle || defaultSub)}</p>
          <div class="tm-pricing-controls-row">
            <div class="tm-region-toggle" role="group" aria-label="Display currency">
              <button type="button" class="tm-region-btn ${currentPricingRegion === 'USD' ? 'active' : ''}" data-tm-region-btn="USD">🌍 Global (USD)</button>
              <button type="button" class="tm-region-btn ${currentPricingRegion === 'INR' ? 'active' : ''}" data-tm-region-btn="INR">🇮🇳 India (INR)</button>
            </div>
            <div class="tm-pack-tier-toggle" role="group" aria-label="Pack size range">
              <button type="button" class="tm-pack-tier-btn ${currentPackTier === 'volume' ? 'active' : ''}" data-tm-tier-btn="volume">${isIndia ? '💎 Volume (₹799–₹1,799)' : '💎 Volume (200–1,000 CR)'}</button>
              <button type="button" class="tm-pack-tier-btn ${currentPackTier === 'mini' ? 'active' : ''}" data-tm-tier-btn="mini">${isIndia ? '⚡ Mini (₹49–₹499)' : '⚡ Mini ($2.99–$6.99)'}</button>
            </div>
          </div>
          <div class="tm-india-promo-banner" data-tm-promo-banner style="display:none;"></div>
        </div>

        <div id="tmCheckoutStatus" class="tm-checkout-status" style="display: none;"></div>

        <div class="pro-pricing-grid tm-credits-grid">
          ${cardsHtml}
        </div>

        <div class="tm-guarantee-note">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          <span>Instant Credits • Never Expire • Final &amp; Non-Refundable Digital Access • Cards, Apple Pay &amp; India UPI</span>
        </div>
      </div>
    `;

    backdrop.style.display = 'flex';
    applyRegionPricing(backdrop);

    backdrop.querySelectorAll('[data-tm-region-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setPricingRegion(btn.getAttribute('data-tm-region-btn'));
      });
    });

    backdrop.querySelectorAll('[data-tm-tier-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setPackTier(btn.getAttribute('data-tm-tier-btn'));
      });
    });

    document.getElementById('closeProModalBtn').onclick = closeCreditsModal;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeCreditsModal();
    };

    backdrop.querySelectorAll('.btn-checkout-plan[data-pack]').forEach((btn) => {
      btn.onclick = () => {
        startDodoCheckout(btn.dataset.resolvedPack || btn.dataset.pack);
      };
    });
  }

  function closeCreditsModal() {
    const backdrop = document.getElementById('tmProModalBackdrop');
    if (backdrop) backdrop.style.display = 'none';
  }

  // ── Toast Notification ──
  function showAuthToast(msg) {
    let toast = document.getElementById('tmAuthToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'tmAuthToast';
      toast.className = 'tm-auth-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('visible');
    setTimeout(() => {
      toast.classList.remove('visible');
    }, 4500);
  }

  // ── Server-Side Gatekeeper (Weekly Free Single Stream OR Prepaid Credits) ──
  async function authorizeRun(streamCount = 1, options = {}) {
    if (!sessionReady) {
      await syncFromServer();
    }

    const mode =
      options?.mode ||
      (options?.requirePro ? 'channel' : 'single');
    const count = Math.max(0, Math.floor(Number(streamCount) || 0));
    const credits = Math.max(
      1,
      Math.floor(Number(options?.credits ?? (count || 1)) || 1)
    );
    const checkOnly = Boolean(options?.checkOnly);
    const silent = Boolean(options?.silent);
    const forceCredits = Boolean(options?.forceCredits);

    try {
      const res = await apiRequest('/api/quota/consume', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          count,
          credits,
          checkOnly,
          forceCredits,
        }),
      });

      lastRunAuth = res.data || null;
      if (res.data?.renderToken) {
        storeRenderTicket(res.data.renderToken, 'extract');
      }
      if (res.data) {
        applyServerState({ user: res.data.user, quota: res.data.quota });
      }

      if (res.ok && res.data?.allowed) {
        if (
          !checkOnly &&
          !currentUser &&
          res.data?.reason === 'guest' &&
          Number(res.data?.quota?.remaining ?? 1) === 0
        ) {
          pendingGuestExhaustedPrompt = true;
        }
        return true;
      }

      if (silent) {
        return false;
      }

      const reason = res.data?.reason;
      if (reason === 'auth_required' || reason === 'guest_limit') {
        pendingGuestExhaustedPrompt = false;
        openAuthModal(
          mode === 'channel' || mode === 'batch' || mode === 'comments' || credits > 1
            ? 'Bulk & high-volume exports require a Google account. Sign in to unlock weekly free quotas (15k Chats, 2k Comments, 15k Transcript Words) or buy never-expiring credit packs!'
            : mode === 'live_chat'
              ? 'Sign in with Google for 15,000 free Live Chats every week (no credit card required)!'
              : mode === 'comments_free'
                ? 'Sign in with Google for 2,000 free Video, Shorts & Community Post comments every week!'
                : mode === 'transcript'
                  ? 'Sign in with Google for 15,000 free Transcript Words every week (SRT, VTT, TXT, Excel & CSV included)!'
                  : `Sign in with Google to unlock ${FREE_WEEKLY_LIMIT} free stream earnings audits every week!`
        );
        return false;
      }
      if (reason === 'credits_required') {
        const needed = res.data?.creditsNeeded || credits;
        const bal = res.data?.creditsBalance ?? (currentUser?.creditsBalance || 0);
        const targetTier = needed > 100 ? 'volume' : null;
        const firstPrice = getPackDisplayPricing(CREDIT_PACK_CATALOG[0], targetTier);
        if (res.data?.freeExhausted) {
          const exhaustedTitle = mode === 'live_chat'
            ? `Weekly Free Live Chat Limit Reached (15,000/15,000 used)`
            : mode === 'comments_free'
              ? `Weekly Free Comments Limit Reached (2,000/2,000 used)`
              : mode === 'transcript'
                ? `Weekly Free Transcript Words Limit Reached (15,000/15,000 used)`
                : `Weekly Free Earnings Limit Reached (${FREE_WEEKLY_LIMIT}/${FREE_WEEKLY_LIMIT} used)`;
          openCreditsModal(
            `${exhaustedTitle}. You need ${needed} credit (balance: ${bal}). Grab ${firstPrice.credits} credits from ${firstPrice.symbol}${firstPrice.amount} — never expire!`,
            { neededCredits: needed }
          );
        } else {
          const modeName =
            mode === 'channel'
              ? 'Channel Date Range'
              : mode === 'batch'
                ? 'Custom URL Batch'
                : 'This export';
          openCreditsModal(
            `${modeName} requires ${needed} credit(s) — your current balance is ${bal}. Top up never-expiring credits below!`,
            { neededCredits: needed }
          );
        }
        return false;
      }

      showAuthToast(res.data?.error || 'Unable to verify quota/credits. Please try again.');
      return false;
    } catch {
      showAuthToast('Network error verifying quota/credits. Please check your connection.');
      return false;
    }
  }

  function checkQuotaAndGate(streamCount = 1, options = {}) {
    const mode = options?.mode || 'single';
    const creditsBal = Number(currentUser?.creditsBalance || 0);
    if (mode === 'channel' || mode === 'batch') {
      if (!currentUser) {
        openAuthModal(
          'Sign in with Google and use Credits for Custom URL Batch & Channel Date Range.'
        );
        return false;
      }
      if (creditsBal < streamCount) {
        openCreditsModal();
        return false;
      }
      return true;
    }
    if (!currentUser) {
      pendingGuestExhaustedPrompt = false;
      openAuthModal(
        `Sign in with Google to get ${FREE_WEEKLY_LIMIT} free single-stream runs every week!`
      );
      return false;
    }
    const used = Number(quotaState.userUsed || 0);
    if (used + streamCount <= FREE_WEEKLY_LIMIT) return true;
    if (creditsBal >= streamCount) return true;
    openCreditsModal();
    return false;
  }

  function maybePromptGuestUpgrade() {
    return false;
  }

  function getFreeWeeklyRemaining() {
    if (!currentUser) return 0;
    return Math.max(0, FREE_WEEKLY_LIMIT - Number(quotaState.userUsed || 0));
  }

  function getFreeLiveChatsRemaining() {
    if (!currentUser) return 0;
    if (quotaState.chatsRemaining !== undefined) {
      return Math.max(0, Number(quotaState.chatsRemaining || 0));
    }
    return Math.max(0, FREE_LIVE_CHATS_WEEKLY - Number(quotaState.chatsUsed || 0));
  }

  function getFreeCommentsRemaining() {
    if (!currentUser) return 0;
    if (quotaState.commentsRemaining !== undefined) {
      return Math.max(0, Number(quotaState.commentsRemaining || 0));
    }
    return Math.max(0, FREE_COMMENTS_WEEKLY - Number(quotaState.commentsUsed || 0));
  }

  function getFreeTranscriptWordsRemaining() {
    if (!currentUser) return 0;
    if (quotaState.transcriptRemaining !== undefined) {
      return Math.max(0, Number(quotaState.transcriptRemaining || 0));
    }
    return Math.max(0, FREE_TRANSCRIPT_WORDS_WEEKLY - Number(quotaState.transcriptUsed || 0));
  }

  function getRemainingStreams() {
    if (!currentUser) return 0;
    const creditsBal = Number(currentUser?.creditsBalance || 0);
    const freeLeft = getFreeWeeklyRemaining();
    return freeLeft + creditsBal;
  }

  async function settleChatVolumeCredits(totalMessages, streamId) {
    // Option 1 Flat Pricing: 1 Credit = 1 Full Stream Audit (No extra volume surcharge)
    return { ok: true, deducted: 0, requiredExtraCredits: 0 };
  }

  async function unlockRemainingChatCredits({
    streamId = '',
    totalMessages = 0,
    unlockedCount = 0,
    creditsNeeded = 1,
    silent = false,
  } = {}) {
    if (!sessionReady) {
      await syncFromServer();
    }
    if (!currentUser) {
      if (!silent) {
        openAuthModal(
          'Sign in with Google and add Credits to unlock the remaining live chat messages cleanly.'
        );
      }
      return { ok: false, reason: 'auth_required', deducted: 0 };
    }

    const bal = Math.max(0, Number(currentUser.creditsBalance || 0));
    if (bal < 1) {
      if (!silent) {
        const neededDisplay = Math.max(1, Math.floor(Number(creditsNeeded) || 1));
        openCreditsModal(
          `Unlocking remaining chats requires up to ${neededDisplay} credit(s) (1 Credit = 3,000 Live Chats). Your current balance is 0 CR.`
        );
      }
      return { ok: false, reason: 'credits_required', deducted: 0, creditsRemaining: bal };
    }

    try {
      const res = await apiRequest('/api/credits/settle', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'unlock',
          streamId,
          totalMessages,
          unlockedCount,
          creditsNeeded,
        }),
      });
      if (res.ok && res.data?.user) {
        if (res.data?.renderToken) {
          storeRenderTicket(res.data.renderToken, 'extract');
        }
        applyServerState({ user: res.data.user, quota: res.data.quota });
        return res.data;
      }
      if (!silent) {
        showAuthToast(res.data?.error || 'Could not unlock remaining chats. Please try again.');
      }
      return { ok: false, reason: res.data?.error || 'unlock_failed', deducted: 0 };
    } catch {
      if (!silent) {
        showAuthToast('Network error unlocking remaining chats. Please try again.');
      }
      return { ok: false, reason: 'network_error', deducted: 0 };
    }
  }

  // ── User-Scoped Checkpoint Store (IndexedDB + Safe LocalStorage Fallback) ──
  const CKPT_DB_NAME = 'TubeMetrixCheckpointsDB';
  const CKPT_STORE_NAME = 'checkpoints';
  const CKPT_LS_PREFIX = 'tm_ckpt_';
  const CKPT_TTL_MS = 48 * 60 * 60 * 1000;

  function openCheckpointDb() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(CKPT_DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(CKPT_STORE_NAME)) {
            db.createObjectStore(CKPT_STORE_NAME);
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async function saveCheckpoint(key, data, { allowGuest = false } = {}) {
    if (!key || !data || typeof data !== 'object') return false;
    const ownerId = currentUser?.id || null;
    if (!ownerId && !allowGuest) return false;

    const wrapped = {
      ...data,
      __meta: {
        userId: ownerId,
        allowGuest: Boolean(allowGuest),
        savedAt: Date.now(),
      },
    };

    const db = await openCheckpointDb();
    if (db) {
      const ok = await new Promise((resolve) => {
        try {
          const tx = db.transaction(CKPT_STORE_NAME, 'readwrite');
          tx.objectStore(CKPT_STORE_NAME).put(wrapped, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
      if (ok) {
        try {
          localStorage.removeItem(CKPT_LS_PREFIX + key);
        } catch { }
        return true;
      }
    }

    try {
      const jsonStr = JSON.stringify(wrapped);
      if (jsonStr.length < 1_500_000) {
        localStorage.setItem(CKPT_LS_PREFIX + key, jsonStr);
        return true;
      }
    } catch { }
    return false;
  }

  async function loadCheckpoint(key) {
    if (!key) return null;
    if (!sessionReady) {
      await syncFromServer();
    }

    let record = null;
    const db = await openCheckpointDb();
    if (db) {
      record = await new Promise((resolve) => {
        try {
          const tx = db.transaction(CKPT_STORE_NAME, 'readonly');
          const req = tx.objectStore(CKPT_STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }

    if (!record) {
      try {
        const raw = localStorage.getItem(CKPT_LS_PREFIX + key);
        if (raw) record = JSON.parse(raw);
      } catch { }
    }

    if (!record || typeof record !== 'object') return null;

    const meta = record.__meta || {};
    if (!meta.savedAt || Date.now() - Number(meta.savedAt) > CKPT_TTL_MS) {
      await clearCheckpoint(key);
      return null;
    }

    const ownerId = meta.userId || null;
    const activeId = currentUser?.id || null;
    if (ownerId) {
      if (!activeId || activeId !== ownerId) {
        return null;
      }
    } else if (!meta.allowGuest) {
      return null;
    }

    const clean = { ...record };
    delete clean.__meta;
    return clean;
  }

  async function clearCheckpoint(key) {
    if (!key) return;
    try {
      localStorage.removeItem(CKPT_LS_PREFIX + key);
    } catch { }
    const db = await openCheckpointDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(CKPT_STORE_NAME, 'readwrite');
          tx.objectStore(CKPT_STORE_NAME).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  async function clearAllCheckpoints() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CKPT_LS_PREFIX)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch { }
    const db = await openCheckpointDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(CKPT_STORE_NAME, 'readwrite');
          tx.objectStore(CKPT_STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  function incrementUsage() { }

  // ── Feature Locks for Channel Date Range & Batch Tabs ──
  function updateFeatureLocks() {
    const credits = currentUser ? Math.max(0, Number(currentUser.creditsBalance || 0)) : 0;
    const hasCreditUnlock = Boolean(currentUser && credits > 0);

    const pills = [
      document.getElementById('channelTabProPill'),
      document.getElementById('channelChatTabProPill'),
    ];
    pills.forEach((pill) => {
      if (pill) {
        if (hasCreditUnlock) {
          pill.className = 'tab-pro-pill unlocked';
          pill.innerHTML = `💎 ${credits} CR`;
        } else {
          pill.className = 'tab-pro-pill';
          pill.innerHTML = '💎 CREDITS';
        }
      }
    });

    const lockBanners = [
      document.getElementById('channelProLock'),
      document.getElementById('channelChatProLock'),
    ];
    const formControls = [
      document.getElementById('channelFormControls'),
      document.getElementById('channelChatFormControls'),
    ];

    lockBanners.forEach((banner) => {
      if (banner) banner.style.display = hasCreditUnlock ? 'none' : 'block';
    });

    formControls.forEach((ctrl) => {
      if (ctrl) {
        ctrl.classList.toggle('panel-pro-locked', !hasCreditUnlock);
      }
    });

    const unlockBtns = [
      document.getElementById('unlockChannelProBtn'),
      document.getElementById('unlockChatChannelProBtn'),
    ];
    unlockBtns.forEach((btn) => {
      if (btn && !btn.dataset.wired) {
        btn.dataset.wired = 'true';
        btn.addEventListener('click', () => {
          openCreditsModal();
        });
      }
    });

    const switchBtns = [
      document.getElementById('switchSingleStreamBtn'),
      document.getElementById('switchChatSingleStreamBtn'),
    ];
    switchBtns.forEach((btn) => {
      if (btn && !btn.dataset.wired) {
        btn.dataset.wired = 'true';
        btn.addEventListener('click', () => {
          const singleTab = document.querySelector('.tab-btn[data-mode="single"]');
          if (singleTab) singleTab.click();
        });
      }
    });

    if (typeof window.refreshMultiBatchUI === 'function') {
      try {
        window.refreshMultiBatchUI();
      } catch { }
    }
    if (typeof window.refreshSingleQuotaBars === 'function') {
      try {
        window.refreshSingleQuotaBars();
      } catch { }
    }
  }

  // ── Public Global API ──
  window.TubeMetrixAuth = {
    getUser: () => (currentUser ? { ...currentUser } : null),
    isLoggedIn: () => Boolean(currentUser),
    whenReady: () => (sessionReady ? Promise.resolve() : syncFromServer()),
    getCreditsBalance: () => (currentUser ? Math.max(0, Number(currentUser.creditsBalance || 0)) : 0),
    hasCredits: () => Boolean(currentUser && Number(currentUser.creditsBalance || 0) > 0),
    isPro: () => Boolean(currentUser && Number(currentUser.creditsBalance || 0) > 0),
    isPremiumBackupEligible: () =>
      Boolean(
        currentUser &&
        (currentUser.isPremiumBackupEligible ||
          Number(currentUser.totalPurchasedCredits || 0) > 0 ||
          Number(currentUser.creditsBalance || 0) > 0)
      ),
    FREE_WEEKLY_LIMIT,
    FREE_LIVE_CHATS_WEEKLY,
    FREE_COMMENTS_WEEKLY,
    FREE_TRANSCRIPT_WORDS_WEEKLY,
    TRANSCRIPT_WORDS_PER_CREDIT,
    FREE_CHAT_CHUNK_LIMIT,
    getFreeWeeklyRemaining,
    getFreeLiveChatsRemaining,
    getFreeCommentsRemaining,
    getFreeTranscriptWordsRemaining,
    getRemainingStreams,
    getLastRunAuth: () => (lastRunAuth ? { ...lastRunAuth } : null),
    getRenderToken: getValidExtractToken,
    ensurePublicRenderToken,
    getRenderHeaders,
    settleChatVolumeCredits,
    unlockRemainingChatCredits,
    checkpoints: {
      save: saveCheckpoint,
      load: loadCheckpoint,
      clear: clearCheckpoint,
      clearAll: clearAllCheckpoints,
    },
    checkQuota: checkQuotaAndGate,
    authorizeRun,
    maybePromptGuestUpgrade,
    incrementUsage,
    refreshSession: syncFromServer,
    openAuthModal,
    openCreditsModal,
    openProModal: openCreditsModal,
    startCheckout: startDodoCheckout,
    signOut: signOutUser,
    updateProLocks: updateFeatureLocks,
    updateFeatureLocks,
    getPricingRegion: () => currentPricingRegion,
    setPricingRegion,
    getPackTier: () => currentPackTier,
    setPackTier,
  };

  // ── Init on DOM Ready ──
  document.addEventListener('DOMContentLoaded', async () => {
    purgeLegacyStorage();
    applyRegionPricing(document);
    renderAuthNav();
    updateFeatureLocks();
    await syncFromServer();
    await handleCheckoutReturnIfNeeded();
    initGoogleIdentity();
  });
})();
