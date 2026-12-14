/**

 * TubeMetrix — YouTube Live Chat & Comments Downloader & Interactive View Engine

 * High-Speed In-Memory Client Engine (100% Client-Side Processing & Offline Viewer)

 */



(function () {

  'use strict';



  const API_BASE = 'https://tubemetrix-ap.onrender.com/api/youtube';

  const FREE_LIVE_CHAT_LIMIT = 15000;

  const FREE_COMMENTS_LIMIT = 2000;

  const MAX_MULTI_STREAMS = 1000;



  async function fetchJsonWithRetry(url, payload, maxRetries = 1, options = {}) {

    const scope = options?.scope || 'extract';
    const authMode = options?.authMode || '';
    let lastErr = null;
    let refreshedAuth = false;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {

      try {

        const hdrs = window.TubeMetrixAuth?.getRenderHeaders
          ? await window.TubeMetrixAuth.getRenderHeaders(scope)
          : { 'Content-Type': 'application/json' };

        const resp = await fetch(url, {

          method: 'POST',

          headers: hdrs,

          body: JSON.stringify(payload),

          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(65000) : undefined,

        });

        if (!resp.ok) {

          if (resp.status === 401 && !refreshedAuth && window.TubeMetrixAuth) {
            refreshedAuth = true;
            if (scope === 'public' && window.TubeMetrixAuth.ensurePublicRenderToken) {
              await window.TubeMetrixAuth.ensurePublicRenderToken(true);
              continue;
            }
            if (authMode && window.TubeMetrixAuth.authorizeRun) {
              const rOk = await window.TubeMetrixAuth.authorizeRun(1, { mode: authMode, credits: 1, checkOnly: true, silent: true });
              if (rOk) continue;
            }
          }

          if (attempt < maxRetries && [429, 502, 503, 504].includes(resp.status)) {

            await new Promise((r) => setTimeout(r, 1200 + attempt * 600));

            continue;

          }

          throw new Error(`HTTP error ${resp.status}`);

        }

        return await resp.json();

      } catch (err) {

        lastErr = err;

        if (attempt < maxRetries) {

          await new Promise((r) => setTimeout(r, 1200 + attempt * 600));

          continue;

        }

        throw lastErr;

      }

    }

    throw lastErr || new Error('Network error');

  }



  function buildCommentsStatsFromList(commentsList, vid, title) {

    const authors = new Set();

    let likesTotal = 0;

    const normalized = (commentsList || []).map((c, idx) => {

      const a = c.author || 'Commenter';

      authors.add(a);

      likesTotal += Number(c.likes || 0);

      return { ...c, idx: idx + 1, stream_id: c.stream_id || vid };

    });

    return {

      success: true,

      video_id: vid,

      title: title || `Video [${vid}]`,

      total_comments: normalized.length,

      unique_commenters: authors.size,

      total_likes: likesTotal,

      comments: normalized,

    };

  }



  // Application State

  const state = {

    activeMode: 'single', // 'single', 'channel', 'multi', 'comments', 'view'

    multiUrlQueue: [],

    liveChatData: null,

    filteredMessages: [],

    activeChatFilter: 'all',

    activeChatSort: 'time-asc',

    commentsData: null,

    filteredComments: [],

    activeCommSort: 'newest-first',
    activeCommReplyFilter: 'all',
    excludeBotsFromLeaderboard: true,
    chatCurrentPage: 1,
    chatPageSize: 100,
    commCurrentPage: 1,
    commPageSize: 100,

    theme: localStorage.getItem('TubeMetrix_theme') || localStorage.getItem('theme') || 'dark',



    lastExtractionType: 'chats',



    // Interactive View Results Window Modal State

    viewer: {

      data: null,

      sourceType: 'chats', // 'chats' or 'comments'

      filteredMessages: [],

      authorCounts: {},

      style: 'table', // 'table' or 'feed'

      filters: {

        streamId: 'all',

        event: 'all',

        role: 'all',

        minAmount: 0,

        sort: 'time-asc',

        searchQuery: ''

      }

    }

  };



  // DOM Elements

  const el = {

    // Theme

    themeToggleBtn: document.getElementById('themeToggleBtn'),

    themeIcon: document.getElementById('themeIcon'),

    themeText: document.getElementById('themeText'),



    // Mode tabs & panels

    tabBtns: document.querySelectorAll('.mode-tabs .tab-btn[data-mode]'),

    panels: {

      single: document.getElementById('panel-single'),

      channel: document.getElementById('panel-channel'),

      multi: document.getElementById('panel-multi'),

      comments: document.getElementById('panel-comments')

    },



    // Mode A: Single Stream

    chatSingleUrlInput: document.getElementById('chatSingleUrlInput'),

    chatSmartDetectBar: document.getElementById('chatSmartDetectBar'),

    chatSmartFallbackBar: document.getElementById('chatSmartFallbackBar'),

    singleChatCostBar: document.getElementById('singleChatCostBar'),

    commSmartDetectBar: document.getElementById('commSmartDetectBar'),

    pasteChatSingleBtn: document.getElementById('pasteChatSingleBtn'),

    startChatSingleBtn: document.getElementById('startChatSingleBtn'),



    // Mode B: Channel

    chatChannelUrlInput: document.getElementById('chatChannelUrlInput'),

    chatFromDateInput: document.getElementById('chatFromDateInput'),

    chatToDateInput: document.getElementById('chatToDateInput'),

    startChatChannelBtn: document.getElementById('startChatChannelBtn'),



    // Mode C: Multi-URL Batch

    chatMultiUrlInput: document.getElementById('chatMultiUrlInput'),

    addChatUrlBtn: document.getElementById('addChatUrlBtn'),

    chatQueueCount: document.getElementById('chatQueueCount'),

    chatBatchLimitNotice: document.getElementById('chatBatchLimitNotice'),

    chatBatchQueueLimitText: document.getElementById('chatBatchQueueLimitText'),

    clearAllChatUrlsBtn: document.getElementById('clearAllChatUrlsBtn'),

    chatUrlQueueList: document.getElementById('chatUrlQueueList'),

    startChatMultiBtn: document.getElementById('startChatMultiBtn'),

    multiTabBadge: document.getElementById('multiTabBadge'),

    chatBatchTargetSelect: document.getElementById('chatBatchTargetSelect'),

    chatBatchCommLimitWrap: document.getElementById('chatBatchCommLimitWrap'),

    chatBatchCommLimitSelect: document.getElementById('chatBatchCommLimitSelect'),



    // Mode D: Comments

    commentsUrlInput: document.getElementById('commentsUrlInput'),

    pasteCommentsBtn: document.getElementById('pasteCommentsBtn'),

    commentsLimitSelect: document.getElementById('commentsLimitSelect'),

    commIncludeRepliesCheck: document.getElementById('commIncludeRepliesCheck'),
    batchIncludeRepliesCheck: document.getElementById('batchIncludeRepliesCheck'),
    commReplyModeBothBtn: document.getElementById('commReplyModeBothBtn'),
    commReplyModeMainBtn: document.getElementById('commReplyModeMainBtn'),

    startCommentsBtn: document.getElementById('startCommentsBtn'),



    // Modal Window for Interactive Result Viewing (Direct Online View - No Download Needed)

    viewResultsModal: document.getElementById('viewResultsModal'),

    viewModalOverlay: document.getElementById('viewModalOverlay'),

    vmCloseBtn: document.getElementById('vmCloseBtn'),

    vmCloseFooterBtn: document.getElementById('vmCloseFooterBtn'),

    vmTypeBadge: document.getElementById('vmTypeBadge'),

    vmTitle: document.getElementById('vmTitle'),

    vmCounter: document.getElementById('vmCounter'),

    vmLoadLocalFileBtn: document.getElementById('vmLoadLocalFileBtn'),

    vmFileInput: document.getElementById('vmFileInput'),



    vmQuickBar: document.getElementById('vmQuickBar'),

    vmPillAll: document.getElementById('vmPillAll'),

    vmPillSc: document.getElementById('vmPillSc'),

    vmPillMem: document.getElementById('vmPillMem'),

    vmPillJewels: document.getElementById('vmPillJewels'),

    vmPillNormal: document.getElementById('vmPillNormal'),



    vmToggleTableBtn: document.getElementById('vmToggleTableBtn'),

    vmToggleFeedBtn: document.getElementById('vmToggleFeedBtn'),



    vmStreamFilterGroup: document.getElementById('vmStreamFilterGroup'),

    vmFilterStream: document.getElementById('vmFilterStream'),

    vmRoleFilterGroup: document.getElementById('vmRoleFilterGroup'),

    vmFilterRole: document.getElementById('vmFilterRole'),

    vmMinAmountFilterGroup: document.getElementById('vmMinAmountFilterGroup'),

    vmFilterMinAmount: document.getElementById('vmFilterMinAmount'),

    vmFilterSort: document.getElementById('vmFilterSort'),

    vmSearchInput: document.getElementById('vmSearchInput'),

    vmSearchClearBtn: document.getElementById('vmSearchClearBtn'),

    vmResetFiltersBtn: document.getElementById('vmResetFiltersBtn'),



    vmTableContainer: document.getElementById('vmTableContainer'),

    vmTableBody: document.getElementById('vmTableBody'),

    vmFeedContainer: document.getElementById('vmFeedContainer'),

    vmFeedStream: document.getElementById('vmFeedStream'),



    vmFooterStatus: document.getElementById('vmFooterStatus'),

    vmExportExcelBtn: document.getElementById('vmExportExcelBtn'),

    vmExportTxtBtn: document.getElementById('vmExportTxtBtn'),

    vmExportCsvBtn: document.getElementById('vmExportCsvBtn'),

    vmCopyVisibleBtn: document.getElementById('vmCopyVisibleBtn'),



    // Trigger Buttons

    openChatViewModalBtn: document.getElementById('openChatViewModalBtn'),

    openCommViewModalBtn: document.getElementById('openCommViewModalBtn'),

    quickViewBtn: document.getElementById('quickViewBtn'),

    progressActions: document.getElementById('progressActions'),



    // Level A: Live Credits Meter & Pause/Resume Checkpoints

    chatResumeBanner: document.getElementById('chatResumeBanner'),

    chatLiveCreditBar: document.getElementById('chatLiveCreditBar'),

    chatLiveCreditPill: document.getElementById('chatLiveCreditPill'),

    chatLiveMeterNote: document.getElementById('chatLiveMeterNote'),

    pauseChatBatchBtn: document.getElementById('pauseChatBatchBtn'),

    chatCreditLimitBanner: document.getElementById('chatCreditLimitBanner'),

    commentsCreditLimitBanner: document.getElementById('commentsCreditLimitBanner'),

    chatBatchCostBar: document.getElementById('chatBatchCostBar'),

    commentsCostPreviewBar: document.getElementById('commentsCostPreviewBar'),



    // Progress Card

    processingCard: document.getElementById('processingCard'),

    statusTitle: document.getElementById('statusTitle'),

    processingElapsedBadge: document.getElementById('processingElapsedBadge'),

    progressPercent: document.getElementById('progressPercent'),

    progressBarFill: document.getElementById('progressBarFill'),

    statusTicker: document.getElementById('statusTicker'),

    countExtracted: document.getElementById('countExtracted'),

    countUnique: document.getElementById('countUnique'),

    countEvents: document.getElementById('countEvents'),

    chatStreamMetricsGrid: document.getElementById('chatStreamMetricsGrid'),

    countChatTotalStreams: document.getElementById('countChatTotalStreams'),

    countChatProcessed: document.getElementById('countChatProcessed'),

    countChatFailed: document.getElementById('countChatFailed'),

    countChatNoChat: document.getElementById('countChatNoChat'),

    countChatMembersOnly: document.getElementById('countChatMembersOnly'),

    labelExtracted: document.getElementById('labelExtracted'),



    // Live Chat Results Section (URL Downloads)

    resultsChatSection: document.getElementById('resultsChatSection'),

    kpiChatTotal: document.getElementById('kpiChatTotal'),

    kpiChatStreamInfo: document.getElementById('kpiChatStreamInfo'),

    kpiChatUnique: document.getElementById('kpiChatUnique'),

    kpiChatSuperchat: document.getElementById('kpiChatSuperchat'),

    kpiChatMemberships: document.getElementById('kpiChatMemberships'),

    kpiChatJewels: document.getElementById('kpiChatJewels'),

    leaderboardCard: document.getElementById('leaderboardCard'),

    toggleExcludeBotsBtn: document.getElementById('toggleExcludeBotsBtn'),

    leaderboardChips: document.getElementById('leaderboardChips'),



    chatFilterTabs: document.getElementById('chatFilterTabs'),

    badgeAllChats: document.getElementById('badgeAllChats'),

    badgeScOnly: document.getElementById('badgeScOnly'),

    badgeMemOnly: document.getElementById('badgeMemOnly'),

    badgeJewelOnly: document.getElementById('badgeJewelOnly'),

    badgeModsOnly: document.getElementById('badgeModsOnly'),

    chatSearchInput: document.getElementById('chatSearchInput'),

    chatSortSelect: document.getElementById('chatSortSelect'),

    chatFeedTableBody: document.getElementById('chatFeedTableBody'),
    chatFeedPagination: document.getElementById('chatFeedPagination'),



    exportChatExcelBtn: document.getElementById('exportChatExcelBtn'),

    exportChatTxtBtn: document.getElementById('exportChatTxtBtn'),

    exportChatCsvBtn: document.getElementById('exportChatCsvBtn'),

    exportChatJsonBtn: document.getElementById('exportChatJsonBtn'),



    // Comments Results Section

    resultsCommentsSection: document.getElementById('resultsCommentsSection'),

    kpiCommTotal: document.getElementById('kpiCommTotal'),

    kpiCommVideoTitle: document.getElementById('kpiCommVideoTitle'),

    kpiCommUnique: document.getElementById('kpiCommUnique'),

    kpiCommTotalLikes: document.getElementById('kpiCommTotalLikes'),

    kpiCommTopLikes: document.getElementById('kpiCommTopLikes'),

    kpiCommTopAuthor: document.getElementById('kpiCommTopAuthor'),



    commSearchInput: document.getElementById('commSearchInput'),

    commRepliesFilterSelect: document.getElementById('commRepliesFilterSelect'),
    commPreDownloadReplySummary: document.getElementById('commPreDownloadReplySummary'),

    commSortSelect: document.getElementById('commSortSelect'),

    commentsTableBody: document.getElementById('commentsTableBody'),
    commentsPagination: document.getElementById('commentsPagination'),



    exportCommExcelBtn: document.getElementById('exportCommExcelBtn'),

    exportCommTxtBtn: document.getElementById('exportCommTxtBtn'),

    exportCommCsvBtn: document.getElementById('exportCommCsvBtn'),

    exportCommJsonBtn: document.getElementById('exportCommJsonBtn')

  };



  // ─────────────────────────────────────────────

  // 1. THEME MANAGEMENT

  // ─────────────────────────────────────────────

  function initTheme() {

    applyTheme(state.theme);

    if (el.themeToggleBtn) {

      el.themeToggleBtn.addEventListener('click', () => {

        state.theme = state.theme === 'light' ? 'dark' : 'light';

        localStorage.setItem('TubeMetrix_theme', state.theme);

        localStorage.setItem('theme', state.theme);

        applyTheme(state.theme);

      });

    }

  }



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



  function applyTheme(t) {

    document.documentElement.setAttribute('data-theme', t);

    document.body.className = t === 'light' ? 'light-mode' : '';

    localStorage.setItem('TubeMetrix_theme', t);

    localStorage.setItem('theme', t);



    const themeIcon = document.getElementById('themeIcon');

    const themeText = document.getElementById('themeText');

    if (t === 'light') {

      if (themeIcon) themeIcon.textContent = '🌙';

      if (themeText) themeText.textContent = 'Dark';

    } else {

      if (themeIcon) themeIcon.textContent = '☀️';

      if (themeText) themeText.textContent = 'Light';

    }

  }



  // ─────────────────────────────────────────────

  // 2. MODE TABS CONTROLLER (Single, Channel, Multi, Comments, View)

  // ─────────────────────────────────────────────

  function initModeTabs() {

    el.tabBtns.forEach(btn => {

      btn.addEventListener('click', () => {

        const mode = btn.dataset.mode;

        switchMode(mode);

      });

    });

    // Check for default mode & prefill URL/Channel/Batch via body data attribute, URL params, or hash
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const reqMode = document.body.dataset.defaultMode || urlParams.get('mode') || (window.location.hash ? window.location.hash.replace('#', '') : null);
      if (reqMode && ['single', 'channel', 'multi', 'batch', 'comments', 'community'].includes(reqMode)) {
        const mappedMode = reqMode === 'community' ? 'comments' : (reqMode === 'batch' ? 'multi' : reqMode);
        switchMode(mappedMode);
      }
      const prefillUrl = (urlParams.get('url') || urlParams.get('v') || urlParams.get('stream') || '').trim();
      const prefillChannel = (urlParams.get('channel') || '').trim();
      const prefillUrls = (urlParams.get('urls') || '').trim();
      const prefillPlaylist = (urlParams.get('playlist') || '').trim();
      const reqTarget = (urlParams.get('target') || '').trim().toLowerCase();

      if (reqTarget === 'comments' || reqTarget === 'chats') {
        if (el.chatBatchTargetSelect) el.chatBatchTargetSelect.value = reqTarget;
        if (el.chatBatchCommLimitWrap) el.chatBatchCommLimitWrap.style.display = reqTarget === 'comments' ? 'flex' : 'none';
      }

      if (prefillUrl) {
        if (el.chatSingleUrlInput) el.chatSingleUrlInput.value = prefillUrl;
        if (el.commentsUrlInput) el.commentsUrlInput.value = prefillUrl;
        if ((reqMode === 'multi' || reqMode === 'batch') && el.chatMultiUrlInput) el.chatMultiUrlInput.value = prefillUrl;
        if (reqMode === 'channel' && el.chatChannelUrlInput && !prefillChannel) el.chatChannelUrlInput.value = prefillUrl;
      }
      if (prefillChannel && el.chatChannelUrlInput) {
        el.chatChannelUrlInput.value = prefillChannel;
      }
      if (prefillUrls) {
        prefillUrls.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).forEach(raw => {
          const vid = extractVideoId(raw);
          if (vid && !state.multiUrlQueue.includes(vid) && state.multiUrlQueue.length < MAX_MULTI_STREAMS) {
            state.multiUrlQueue.push(vid);
          }
        });
        if (typeof updateMultiChatQueueUI === 'function') updateMultiChatQueueUI();
      }
      if (el.chatBatchTargetSelect) {
        el.chatBatchTargetSelect.addEventListener('change', () => {
          const isComm = el.chatBatchTargetSelect.value === 'comments';
          if (el.chatBatchCommLimitWrap) el.chatBatchCommLimitWrap.style.display = isComm ? 'flex' : 'none';
          updateMultiChatQueueUI();
        });
      }
      if (el.chatBatchCommLimitSelect) {
        el.chatBatchCommLimitSelect.addEventListener('change', () => updateMultiChatQueueUI());
      }
      if (prefillPlaylist) {
        switchMode('multi');
        setTimeout(() => importPlaylistUrlsToChatQueue(prefillPlaylist), 150);
      } else if (prefillUrl) {
        setTimeout(() => handleSmartUrlDetection(prefillUrl, (reqMode === 'comments' || reqMode === 'community') ? 'comments' : 'single'), 120);
      }
    } catch (_) {}



    // Channel Date Presets

    document.querySelectorAll('#panel-channel .preset-chip').forEach(chip => {

      chip.addEventListener('click', () => {

        document.querySelectorAll('#panel-channel .preset-chip').forEach(c => c.classList.remove('active'));

        chip.classList.add('active');

        const p = chip.dataset.preset;

        const today = new Date();

        const formatDate = (d) => d.toISOString().split('T')[0];



        if (p === 'all') {

          if (el.chatFromDateInput) el.chatFromDateInput.value = '';

          if (el.chatToDateInput) el.chatToDateInput.value = '';

        } else if (p === '7d') {

          const past = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

          el.chatFromDateInput.value = formatDate(past);

          el.chatToDateInput.value = formatDate(today);

        } else if (p === '30d') {

          const past = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

          el.chatFromDateInput.value = formatDate(past);

          el.chatToDateInput.value = formatDate(today);

        } else if (p === '90d') {

          const past = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);

          el.chatFromDateInput.value = formatDate(past);

          el.chatToDateInput.value = formatDate(today);

        }

      });

    });

    const clearPresetActive = () => {
      document.querySelectorAll('#panel-channel .preset-chip').forEach(c => c.classList.remove('active'));
    };
    if (el.chatFromDateInput) el.chatFromDateInput.addEventListener('input', clearPresetActive);
    if (el.chatToDateInput) el.chatToDateInput.addEventListener('input', clearPresetActive);



    // Paste Buttons & Smart URL Auto-Detection

    if (el.chatSingleUrlInput) {
      el.chatSingleUrlInput.addEventListener('input', () => {
        handleSmartUrlDetection(el.chatSingleUrlInput.value, 'single');
      });
    }

    if (el.commentsUrlInput) {
      el.commentsUrlInput.addEventListener('input', () => {
        handleSmartUrlDetection(el.commentsUrlInput.value, 'comments');
      });
    }

    if (el.pasteChatSingleBtn && el.chatSingleUrlInput) {

      el.pasteChatSingleBtn.addEventListener('click', async () => {

        try {

          const text = await navigator.clipboard.readText();

          if (text) {
            el.chatSingleUrlInput.value = text.trim();
            handleSmartUrlDetection(el.chatSingleUrlInput.value, 'single');
          }

        } catch (e) {

          el.chatSingleUrlInput.focus();

        }

      });

    }



    if (el.pasteCommentsBtn && el.commentsUrlInput) {

      el.pasteCommentsBtn.addEventListener('click', async () => {

        try {

          const text = await navigator.clipboard.readText();

          if (text) {
            el.commentsUrlInput.value = text.trim();
            handleSmartUrlDetection(el.commentsUrlInput.value, 'comments');
          }

        } catch (e) {

          el.commentsUrlInput.focus();

        }

      });

    }



    // Multi-URL Batch Handlers

    if (el.addChatUrlBtn) {

      el.addChatUrlBtn.addEventListener('click', addUrlToChatQueue);

    }

    if (el.chatMultiUrlInput) {

      el.chatMultiUrlInput.addEventListener('keypress', (e) => {

        if (e.key === 'Enter') addUrlToChatQueue();

      });

    }

    if (el.clearAllChatUrlsBtn) {

      el.clearAllChatUrlsBtn.addEventListener('click', () => {

        if (confirm('Clear all added streams from this batch queue?')) {

          state.multiUrlQueue = [];

          updateMultiChatQueueUI();

        }

      });

    }



    // Initialize Free vs PRO queue UI on page load & expose for auth refresh

    window.refreshMultiBatchUI = updateMultiChatQueueUI;

    updateMultiChatQueueUI();



    // Action Triggers

    if (el.startChatSingleBtn) el.startChatSingleBtn.addEventListener('click', startSingleChatExtraction);

    if (el.startChatChannelBtn) el.startChatChannelBtn.addEventListener('click', startChannelChatExtraction);

    if (el.startChatMultiBtn) el.startChatMultiBtn.addEventListener('click', startMultiChatExtraction);

    if (el.startCommentsBtn) el.startCommentsBtn.addEventListener('click', startCommentsDownload);



    // Modal Window Triggers (View Results)

    if (el.openChatViewModalBtn) {

      el.openChatViewModalBtn.addEventListener('click', () => openViewResultsModal('chats'));

    }

    if (el.openCommViewModalBtn) {

      el.openCommViewModalBtn.addEventListener('click', () => openViewResultsModal('comments'));

    }

    if (el.quickViewBtn) {

      el.quickViewBtn.addEventListener('click', () => openViewResultsModal(state.lastExtractionType || 'chats'));

    }



    // Modal Close Triggers

    if (el.vmCloseBtn) el.vmCloseBtn.addEventListener('click', closeViewResultsModal);

    if (el.vmCloseFooterBtn) el.vmCloseFooterBtn.addEventListener('click', closeViewResultsModal);

    if (el.viewModalOverlay) el.viewModalOverlay.addEventListener('click', closeViewResultsModal);

    document.addEventListener('keydown', (e) => {

      if (e.key === 'Escape' && el.viewResultsModal && el.viewResultsModal.style.display !== 'none') {

        closeViewResultsModal();

      }

    });



    // Auto-activate comments mode on dedicated comments downloader page

    if (window.location.pathname.includes('youtube-comments-downloader') || window.location.search.includes('mode=comments')) {

      switchMode('comments');

    }

  }



  function switchMode(mode) {

    state.activeMode = mode;



    el.tabBtns.forEach(btn => {

      btn.classList.toggle('active', btn.dataset.mode === mode);

    });



    Object.keys(el.panels).forEach(k => {

      if (el.panels[k]) el.panels[k].classList.toggle('active', k === mode);

    });



    // Manage results visibility

    if (mode === 'comments') {

      if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';

      if (state.commentsData && el.resultsCommentsSection) el.resultsCommentsSection.style.display = 'block';

    } else {

      if (el.resultsCommentsSection) el.resultsCommentsSection.style.display = 'none';

      if (state.liveChatData && el.resultsChatSection) el.resultsChatSection.style.display = 'block';

    }

  }



  function hideSmartDetectBanners() {
    if (el.chatSmartDetectBar) {
      el.chatSmartDetectBar.style.display = 'none';
      el.chatSmartDetectBar.innerHTML = '';
    }
    if (el.chatSmartFallbackBar) {
      el.chatSmartFallbackBar.style.display = 'none';
      el.chatSmartFallbackBar.innerHTML = '';
    }
    if (el.commSmartDetectBar) {
      el.commSmartDetectBar.style.display = 'none';
      el.commSmartDetectBar.innerHTML = '';
    }
  }

  function renderSmartDetectBanner(barEl, cfg) {
    if (!barEl) return;
    if (!cfg || !cfg.title) {
      barEl.style.display = 'none';
      barEl.innerHTML = '';
      return;
    }
    barEl.innerHTML = '';
    const copy = document.createElement('div');
    copy.className = 'tm-smart-detect-copy';
    const titleEl = document.createElement('div');
    titleEl.className = 'tm-smart-detect-title';
    titleEl.textContent = cfg.title;
    const subEl = document.createElement('div');
    subEl.className = 'tm-smart-detect-sub';
    subEl.textContent = cfg.sub || '';
    copy.appendChild(titleEl);
    if (cfg.sub) copy.appendChild(subEl);
    barEl.appendChild(copy);

    if (cfg.buttonLabel || cfg.dismissLabel) {
      const actions = document.createElement('div');
      actions.className = 'tm-smart-detect-actions';
      if (cfg.buttonLabel && typeof cfg.onAction === 'function') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = cfg.isFallback ? 'tm-smart-fallback-btn' : 'tm-smart-detect-btn';
        actionBtn.textContent = cfg.buttonLabel;
        actionBtn.addEventListener('click', cfg.onAction);
        actions.appendChild(actionBtn);
      }
      if (cfg.dismissLabel) {
        const dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'tm-smart-dismiss-btn';
        dismissBtn.textContent = cfg.dismissLabel;
        dismissBtn.addEventListener('click', () => {
          barEl.style.display = 'none';
          barEl.innerHTML = '';
        });
        actions.appendChild(dismissBtn);
      }
      barEl.appendChild(actions);
    }
    barEl.style.display = 'flex';
  }

  function handleSmartUrlDetection(rawInput, sourcePanel = 'single') {
    if (el.chatSmartFallbackBar) {
      el.chatSmartFallbackBar.style.display = 'none';
      el.chatSmartFallbackBar.innerHTML = '';
    }
    const raw = String(rawInput || '').trim();
    const targetBar = sourcePanel === 'comments' ? el.commSmartDetectBar : el.chatSmartDetectBar;
    if (!raw) {
      if (targetBar) {
        targetBar.style.display = 'none';
        targetBar.innerHTML = '';
      }
      return;
    }

    const commTarget = extractCommentTargetId(raw);
    if (sourcePanel === 'single' && commTarget.kind === 'community_post') {
      if (el.commentsUrlInput) el.commentsUrlInput.value = raw;
      if (el.chatSingleUrlInput) el.chatSingleUrlInput.value = '';
      if (el.chatSmartDetectBar) {
        el.chatSmartDetectBar.style.display = 'none';
        el.chatSmartDetectBar.innerHTML = '';
      }
      switchMode('comments');
      updateCommentsCostPreview();
      renderSmartDetectBanner(el.commSmartDetectBar, {
        title: 'Community Post URL detected — switched to Comments Mode',
        sub: 'Click "Download Comments" above to extract post comments to Excel, CSV, TXT, or JSON.',
        dismissLabel: 'Dismiss',
      });
      return;
    }

    if (commTarget.kind === 'channel_posts_tab') {
      renderSmartDetectBanner(targetBar, {
        title: 'Channel Posts tab URL detected',
        sub: 'Open an individual Community Post on YouTube and copy its direct /post/Ugkx... link to extract its comments.',
        dismissLabel: 'Dismiss',
      });
      return;
    }

    const playlistId = extractPlaylistIdFromInput(raw);
    if (playlistId) {
      const hasSingleVideo = Boolean(extractVideoId(raw));
      renderSmartDetectBanner(targetBar, {
        title: hasSingleVideo ? 'YouTube Playlist parameter (?list=) detected' : 'YouTube Playlist URL detected',
        sub: hasSingleVideo
          ? 'Keep extracting just this video, or import every video in the playlist into the Batch Queue.'
          : 'Import all public videos from this playlist directly into the Batch Queue for Live Chats or Comments.',
        buttonLabel: 'Import Playlist to Batch Queue →',
        dismissLabel: 'Dismiss',
        onAction: () => {
          const targetMode = sourcePanel === 'comments' ? 'comments' : 'chats';
          if (el.chatBatchTargetSelect) el.chatBatchTargetSelect.value = targetMode;
          if (el.chatBatchCommLimitWrap) el.chatBatchCommLimitWrap.style.display = targetMode === 'comments' ? 'flex' : 'none';
          if (typeof updateMultiChatQueueUI === 'function') updateMultiChatQueueUI();
          hideSmartDetectBanners();
          switchMode('multi');
          importPlaylistUrlsToChatQueue(raw);
        },
      });
      return;
    }

    const isShorts = /youtube\.com\/shorts\/([0-9A-Za-z_-]{11})/i.test(raw);
    if (sourcePanel === 'single' && isShorts) {
      renderSmartDetectBanner(el.chatSmartDetectBar, {
        title: 'YouTube Shorts URL detected',
        sub: 'Most Shorts only have Video Comments rather than Live Chat replays. Need Shorts comments instead?',
        buttonLabel: 'Switch to Comments Mode →',
        dismissLabel: 'Dismiss',
        onAction: () => {
          if (el.commentsUrlInput) el.commentsUrlInput.value = raw;
          hideSmartDetectBanners();
          switchMode('comments');
          updateCommentsCostPreview();
        },
      });
      return;
    }

    if (targetBar) {
      targetBar.style.display = 'none';
      targetBar.innerHTML = '';
    }
  }

  function updateViewerSessionButton() { }



  // ─────────────────────────────────────────────

  // 3. CUSTOM URL BATCH QUEUE (Credits System Only)

  // ─────────────────────────────────────────────

  const MAX_CUSTOM_URLS = 1000;

  function extractPlaylistIdFromInput(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    const m = str.match(/(?:\?|&)list=([0-9A-Za-z_-]{12,80})/);
    if (m) return m[1];
    if (/^(?:PL|UU|OL|FL|RD)[0-9A-Za-z_-]{10,78}$/.test(str)) return str;
    return '';
  }

  async function importPlaylistUrlsToChatQueue(rawPlaylistUrl) {
    const pid = extractPlaylistIdFromInput(rawPlaylistUrl);
    if (!pid) return false;
    const btn = el.addChatUrlBtn;
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳ Importing Playlist...</span>';
    }
    try {
      const res = await fetchJsonWithRetry(`${API_BASE}/playlist-videos`, {
        playlist_url: rawPlaylistUrl,
        max_results: MAX_CUSTOM_URLS - state.multiUrlQueue.length,
      }, 1, { scope: 'public' });
      if (!res || !res.success || !Array.isArray(res.videos)) {
        throw new Error(res?.detail || res?.error || 'Could not expand playlist (make sure playlist is public and backend is synced).');
      }
      let added = 0;
      for (const v of res.videos) {
        if (state.multiUrlQueue.length >= MAX_CUSTOM_URLS) break;
        const vid = extractVideoId(v.id || v.url || '');
        if (vid && !state.multiUrlQueue.includes(vid)) {
          state.multiUrlQueue.push(vid);
          added++;
        }
      }
      if (el.chatMultiUrlInput) el.chatMultiUrlInput.value = '';
      updateMultiChatQueueUI();
      if (el.chatBatchQueueLimitText) {
        el.chatBatchQueueLimitText.textContent = `Playlist "${res.title || pid}": imported ${added} video(s) (${state.multiUrlQueue.length} in queue)`;
      }
      return true;
    } catch (err) {
      alert(`Playlist Import Error: ${err.message}`);
      return false;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origText;
      }
    }
  }

  async function addUrlToChatQueue() {

    const raw = el.chatMultiUrlInput.value.trim();

    if (!raw) return;

    if (extractPlaylistIdFromInput(raw)) {
      await importPlaylistUrlsToChatQueue(raw);
      return;
    }

    if (state.multiUrlQueue.length >= MAX_CUSTOM_URLS) {

      alert(`Maximum batch limit reached (${MAX_CUSTOM_URLS} streams).`);

      return;

    }

    const vid = extractVideoId(raw);

    if (!vid) {

      alert('Please enter a valid YouTube stream URL or 11-character Video ID.');

      return;

    }



    if (state.multiUrlQueue.includes(vid)) {

      alert('This stream is already in the batch list.');

      el.chatMultiUrlInput.value = '';

      return;

    }



    state.multiUrlQueue.push(vid);

    el.chatMultiUrlInput.value = '';

    el.chatMultiUrlInput.focus();

    updateMultiChatQueueUI();

  }



  function getBatchTargetConfig() {
    const target = el.chatBatchTargetSelect?.value === 'comments' ? 'comments' : 'chats';
    const perVideoLimit = target === 'comments' ? (parseInt(el.chatBatchCommLimitSelect?.value, 10) || 1000) : 3000;
    const perVideoCredits = target === 'comments' ? Math.max(1, Math.ceil(perVideoLimit / 1000)) : 1;
    return { target, perVideoLimit, perVideoCredits };
  }

  function updateMultiChatQueueUI() {

    const auth = window.TubeMetrixAuth;

    const credits = auth && typeof auth.getCreditsBalance === 'function' ? auth.getCreditsBalance() : 0;

    const hasCredits = credits > 0;

    const count = state.multiUrlQueue.length;

    const { target, perVideoLimit, perVideoCredits } = getBatchTargetConfig();

    const estimatedCredits = count * perVideoCredits;

    if (el.chatQueueCount) el.chatQueueCount.textContent = `${count} Added`;

    if (el.multiTabBadge) el.multiTabBadge.textContent = `${count} Added`;

    if (el.startChatMultiBtn) {
      el.startChatMultiBtn.disabled = count === 0;
      const btnSpan = el.startChatMultiBtn.querySelector('span');
      if (btnSpan) {
        btnSpan.textContent = target === 'comments'
          ? 'Start Batch Video Comments Extraction'
          : 'Start Batch Chat Extraction';
      }
    }

    if (el.clearAllChatUrlsBtn) el.clearAllChatUrlsBtn.style.display = count > 0 ? 'inline-block' : 'none';



    const batchNotice = el.chatBatchLimitNotice || document.querySelector('.mode-panel#panel-multi .batch-limit-pill');

    if (batchNotice) {

      if (hasCredits) {

        batchNotice.className = 'batch-limit-pill pro-pill';

        batchNotice.textContent = target === 'comments'
          ? `💎 ${credits} Credits Available (${perVideoCredits} Cr / ${perVideoLimit.toLocaleString()} comments)`
          : `💎 ${credits} Credits Available (1 Cr / 3k chats)`;

      } else {

        batchNotice.className = 'batch-limit-pill';

        batchNotice.textContent = '💎 Credits Required (No Free Quota)';

      }

    }

    if (el.chatBatchQueueLimitText) {

      el.chatBatchQueueLimitText.textContent = target === 'comments'
        ? `Videos in Batch (${count} Added • ${estimatedCredits} Credit${estimatedCredits === 1 ? '' : 's'} Est.)`
        : `Streams in Batch (${count} Added • ${estimatedCredits} Credit${estimatedCredits === 1 ? '' : 's'} Base)`;

    }



    renderChatBatchPreflightBar(count, credits, auth?.isLoggedIn?.() || false);



    if (!el.chatUrlQueueList) return;



    if (count === 0) {

      el.chatUrlQueueList.innerHTML = `

        <div class="empty-queue-hint">

          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>

          <span>No streams added yet. Paste a YouTube URL above and click <strong>"Add Stream"</strong> (${hasCredits ? `💎 ${credits} Credits Ready — 1 Credit / 3k chats` : 'Requires Credits • No Free Quota'}).</span>

        </div>`;

      return;

    }



    el.chatUrlQueueList.innerHTML = state.multiUrlQueue.map((vid, idx) => `

      <div class="queue-item">

        <span class="queue-item-num">#${idx + 1}</span>

        <span class="queue-item-url">https://www.youtube.com/watch?v=${vid}</span>

        <button class="queue-item-remove" data-idx="${idx}" title="Remove stream">&times;</button>

      </div>

    `).join('');



    el.chatUrlQueueList.querySelectorAll('.queue-item-remove').forEach(btn => {

      btn.addEventListener('click', (e) => {

        const i = parseInt(e.target.dataset.idx, 10);

        state.multiUrlQueue.splice(i, 1);

        updateMultiChatQueueUI();

      });

    });

  }



  function renderChatPreflightBar(barEl, buyBtnId, { toneClass = '', title = '', sub = '', btnLabel = '', btnAction = 'buy', neededCredits = 1, modalSubtitle = '' }) {

    if (!barEl) return;

    if (!title) {

      barEl.style.display = 'none';

      barEl.innerHTML = '';

      return;

    }

    barEl.className = `tm-preflight-cost-bar ${toneClass}`.trim();

    barEl.innerHTML = `

      <div class="tm-preflight-copy">

        <div class="tm-preflight-title">${escapeHtml(title)}</div>

        <div class="tm-preflight-sub">${escapeHtml(sub)}</div>

      </div>

      ${btnLabel ? `<button type="button" class="tm-preflight-buy-btn" id="${buyBtnId}">${escapeHtml(btnLabel)}</button>` : ''}

    `;

    barEl.style.display = 'flex';

    const buyBtn = barEl.querySelector(`#${buyBtnId}`);

    if (buyBtn) {

      buyBtn.addEventListener('click', () => {

        if (btnAction === 'auth') {

          window.TubeMetrixAuth?.openAuthModal?.(modalSubtitle);

        } else {

          window.TubeMetrixAuth?.openCreditsModal?.(modalSubtitle, { neededCredits });

        }

      });

    }

  }



  function renderChatBatchPreflightBar(count, credits, loggedIn) {

    if (!el.chatBatchCostBar) return;

    if (count <= 0) {

      el.chatBatchCostBar.style.display = 'none';

      el.chatBatchCostBar.innerHTML = '';

      return;

    }

    const { target, perVideoLimit, perVideoCredits } = getBatchTargetConfig();
    const totalNeeded = count * perVideoCredits;
    const modeDesc = target === 'comments'
      ? `Bulk playlist/batch comments extraction does not use free quota. ${perVideoCredits} CR unlocks up to ${perVideoLimit.toLocaleString()} comments per video.`
      : 'Bulk batch chat extraction does not use free quota. 1 CR unlocks stream + up to 3,000 chats (1 CR / extra 3k chats).';

    if (!loggedIn) {

      return renderChatPreflightBar(el.chatBatchCostBar, 'chatBatchPreflightBuyBtn', {

        toneClass: 'is-warn',

        title: `🔒 Sign in & Credits Required (${totalNeeded} CR${target === 'chats' ? ' Base + Extra Volume' : ''})`,

        sub: modeDesc,

        btnLabel: '🔑 Sign In / Buy Credits',

        btnAction: 'auth',

        neededCredits: totalNeeded,

        modalSubtitle: `Sign in with Google and buy Credits for your ${count}-video ${target === 'comments' ? 'comments' : 'chat'} batch.`

      });

    }

    if (credits < perVideoCredits) {

      return renderChatPreflightBar(el.chatBatchCostBar, 'chatBatchPreflightBuyBtn', {

        toneClass: 'is-danger',

        title: `⚠️ Insufficient Credits: ${credits} CR Available (Needs ${totalNeeded} CR)`,

        sub: `Top up Credits before starting — needs at least ${perVideoCredits} CR for the first item.`,

        btnLabel: '💎 Recharge Credits',

        neededCredits: totalNeeded,

        modalSubtitle: `Your ${count}-item batch needs ${totalNeeded} CR (currently ${credits} CR). Recharge below.`

      });

    }

    if (credits < totalNeeded) {

      const missing = totalNeeded - credits;

      return renderChatPreflightBar(el.chatBatchCostBar, 'chatBatchPreflightBuyBtn', {

        toneClass: 'is-warn',

        title: `⚠️ Partial Balance: ${credits} CR Available vs ${totalNeeded} CR Estimated`,

        sub: `We'll extract as far as ${credits} CR reaches, pause cleanly at 0 CR with progress saved, and let you resume.`,

        btnLabel: `💎 Top Up +${missing} CR`,

        neededCredits: totalNeeded,

        modalSubtitle: `Your ${count}-item batch needs ${totalNeeded} CR (balance: ${credits} CR). Top up to finish in one pass.`

      });

    }

    return renderChatPreflightBar(el.chatBatchCostBar, 'chatBatchPreflightBuyBtn', {

      title: `✅ Ready: ${totalNeeded} CR Estimated • ${credits} CR Available`,

      sub: target === 'comments'
        ? `Fair billing: ${perVideoCredits} CR per video (up to ${perVideoLimit.toLocaleString()} comments/video, merged cleanly into 1 export).`
        : 'Fair billing: 1 CR per stream (up to 3,000 chats) + 1 CR per extra 3,000 chats actually returned.'

    });

  }



  function updateCommentsCostPreview() {

    if (!el.commentsCostPreviewBar || !el.commentsLimitSelect) return;

    const limit = parseInt(el.commentsLimitSelect.value, 10) || 1000;
    const isFreeTierEligible = limit <= FREE_COMMENTS_LIMIT;
    const neededCredits = Math.max(1, Math.ceil(limit / 1000));
    const auth = window.TubeMetrixAuth;
    const loggedIn = auth?.isLoggedIn?.() || false;
    const credits = auth?.getCreditsBalance?.() ?? 0;
    const freeLeft = auth?.getFreeCommentsRemaining?.() ?? 0;

    if (isFreeTierEligible) {
      if (!loggedIn) {
        return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
          toneClass: 'is-warn',
          title: `🔑 Sign In with Google — 2,000 Free Comments / Week`,
          sub: `Sign in free for 2,000 weekly Video, Shorts & Community Post comments — only actual fetched comments deduct from your pool.`,
          btnLabel: '🔑 Sign In Free (2k/Wk)',
          btnAction: 'auth',
          neededCredits: 1,
          modalSubtitle: `Sign in with Google to get 2,000 free Video, Shorts & Community Post comments every week!`
        });
      }
      if (freeLeft > 0) {
        return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
          title: `✅ Free Comments Pool: ${freeLeft.toLocaleString()} / 2,000 left this week`,
          sub: limit > freeLeft
            ? `First ${freeLeft.toLocaleString()} comments are free; we pause & prompt before using Credits for extra comments.`
            : `Up to ${limit.toLocaleString()} comments covered cleanly by your weekly free pool (exact fetched count deducted).`
        });
      }
      if (credits < neededCredits) {
        return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
          toneClass: 'is-danger',
          title: `⚠️ Weekly Free Comments Used (2,000/2,000) & ${credits} CR Available (Needs ${neededCredits} CR)`,
          sub: `Weekly free comments quota used. Top up Credits (1 CR = 1,000 comments • packs from ₹49 / $2.99) to continue.`,
          btnLabel: '💎 Recharge Credits',
          neededCredits: neededCredits,
          modalSubtitle: `Weekly free comments limit reached (2,000/wk). Recharge Credits — 1 Credit = 1,000 Comments.`
        });
      }
      return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
        title: `⚠️ Weekly Free Comments Limit Used — Uses up to ${neededCredits} CR (${credits} CR Available)`,
        sub: `All 2,000 weekly free comments used. Continuing uses Credits (1 CR = 1,000 comments, zero charge if 0 comments).`
      });
    }

    if (!loggedIn) {
      return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
        toneClass: 'is-warn',
        title: `🔒 Sign In Required • ${neededCredits} Credits Required`,
        sub: `Downloading up to ${limit.toLocaleString()} comments requires ${neededCredits} Credits (1 CR = 1,000 comments).`,
        btnLabel: '🔑 Sign In / Buy Credits',
        btnAction: 'auth',
        neededCredits: neededCredits,
        modalSubtitle: `Downloading up to ${limit.toLocaleString()} comments requires ${neededCredits} Credits (1 CR = 1,000 comments).`
      });
    }
    if (credits < neededCredits) {
      return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
        toneClass: 'is-danger',
        title: `⚠️ Insufficient Credits: ${credits} / ${neededCredits} CR (Needs ${neededCredits - credits} More)`,
        sub: `Downloading up to ${limit.toLocaleString()} comments requires ${neededCredits} Credits. Top up credits to proceed.`,
        btnLabel: '💎 Recharge Credits',
        neededCredits: neededCredits,
        modalSubtitle: `Downloading up to ${limit.toLocaleString()} comments requires ${neededCredits} Credits (1 CR = 1,000 comments).`
      });
    }
    return renderChatPreflightBar(el.commentsCostPreviewBar, 'commentsPreflightBuyBtn', {
      title: `✅ Ready: ${neededCredits} CR • ${credits} CR Available`,
      sub: `High-volume export (up to ${limit.toLocaleString()} comments) uses ${neededCredits} Credits (1 CR = 1,000 comments).`
    });

  }



  function updateSingleChatCostPreview() {
    if (!el.singleChatCostBar) return;
    const auth = window.TubeMetrixAuth;
    const loggedIn = auth?.isLoggedIn?.() || false;
    const credits = auth?.getCreditsBalance?.() ?? 0;
    const freeLeft = auth?.getFreeLiveChatsRemaining?.() ?? 0;

    if (!loggedIn) {
      return renderChatPreflightBar(el.singleChatCostBar, 'singleChatPreflightBtn', {
        toneClass: 'is-warn',
        title: `🔑 Sign In with Google — 15,000 Free Live Chats / Week`,
        sub: `Exact metered free quota: only fetched live chats are deducted (separate from 2,000/wk Video & Post comments).`,
        btnLabel: '🔑 Sign In Free (15k/Wk)',
        btnAction: 'auth',
        neededCredits: 1,
        modalSubtitle: `Sign in with Google for 15,000 free Live Chats + 2,000 free Comments every week!`
      });
    }
    if (freeLeft > 0) {
      return renderChatPreflightBar(el.singleChatCostBar, 'singleChatPreflightBtn', {
        title: `✅ Free Live Chat Pool Ready: ${freeLeft.toLocaleString()} / 15,000 left this week`,
        sub: `Deducts only actual messages fetched — if a stream exceeds ${freeLeft.toLocaleString()} chats, we pause & ask before using Credits.`
      });
    }
    if (credits < 1) {
      return renderChatPreflightBar(el.singleChatCostBar, 'singleChatPreflightBtn', {
        toneClass: 'is-danger',
        title: `⚠️ Weekly Free Live Chats Used (15,000/15,000) & 0 CR Available`,
        sub: `Weekly free limit reached. Top up never-expiring Credits (1 CR = 3,000 Live Chats • ₹49 / $2.99 packs) to continue.`,
        btnLabel: '💎 Buy Credits',
        neededCredits: 1,
        modalSubtitle: `Weekly free live chat limit reached (15,000/15,000 used). Top up Credits — 1 Credit = 3,000 Live Chats!`
      });
    }
    return renderChatPreflightBar(el.singleChatCostBar, 'singleChatPreflightBtn', {
      title: `⚠️ Weekly Free Limit Used — Continuing Uses Credits (${credits} CR Available)`,
      sub: `All 15,000 weekly free chats used. Continuing unlocks 3,000 chats per Credit (0 CR deducted if no live chat replay exists).`
    });
  }

  window.refreshSingleQuotaBars = () => {
    updateSingleChatCostPreview();
    updateCommentsCostPreview();
  };

  window.refreshMultiBatchUI = () => {

    updateMultiChatQueueUI();

    updateSingleChatCostPreview();

    updateCommentsCostPreview();

  };



  // ─────────────────────────────────────────────

  // 4. API CALLS & EXTRACTION ENGINES

  // ─────────────────────────────────────────────

  function extractVideoId(urlOrId) {

    if (!urlOrId) return '';

    const clean = urlOrId.trim();

    const m = clean.match(/(?:v=|\/|be\/|shorts\/|live\/)([0-9A-Za-z_-]{11})/);

    return m ? m[1] : (clean.length === 11 ? clean : '');

  }

  function extractCommentTargetId(urlOrId) {

    if (!urlOrId) return { id: '', kind: '' };

    const clean = urlOrId.trim();

    const postMatch =
      clean.match(/(?:\/post\/|[?&]lb=)([0-9A-Za-z_-]{20,50})/) ||
      clean.match(/\b(Ugk[0-9A-Za-z_-]{20,50})\b/);

    if (postMatch && postMatch[1]) {

      return { id: postMatch[1], kind: 'community_post' };

    }

    if (/youtube\.com\/(?:@[^/]+|channel\/[^/]+|c\/[^/]+)\/(?:posts|community)(?:[/?#]|$)/i.test(clean)) {

      return { id: '', kind: 'channel_posts_tab' };

    }

    const vid = extractVideoId(clean);

    if (vid && vid.length === 11) {

      return { id: vid, kind: 'video' };

    }

    return { id: '', kind: '' };

  }



  let chatProgressHeartbeatTimer = null;

  let chatElapsedTimer = null;

  let chatProcessStartedAt = 0;



  function formatElapsedBadge(ms) {

    const totalSec = Math.max(0, Math.floor(ms / 1000));

    const mins = Math.floor(totalSec / 60);

    const secs = totalSec % 60;

    return `⏱ ${mins}:${String(secs).padStart(2, '0')}`;

  }



  function startChatElapsedTimer() {

    if (chatElapsedTimer) clearInterval(chatElapsedTimer);

    chatProcessStartedAt = Date.now();

    if (el.processingElapsedBadge) {

      el.processingElapsedBadge.textContent = '⏱ 0:00';

      el.processingElapsedBadge.style.display = 'inline-block';

    }

    chatElapsedTimer = setInterval(() => {

      if (el.processingElapsedBadge && chatProcessStartedAt > 0) {

        el.processingElapsedBadge.textContent = formatElapsedBadge(Date.now() - chatProcessStartedAt);

      }

    }, 500);

  }



  function stopChatElapsedTimer() {

    if (chatElapsedTimer) {

      clearInterval(chatElapsedTimer);

      chatElapsedTimer = null;

    }

  }



  function startChatProgressHeartbeat(startPct, maxPct, stageTexts) {

    stopChatProgressHeartbeat();

    let currentPct = Number(startPct) || 15;

    let stageIdx = 0;

    const stages = Array.isArray(stageTexts) && stageTexts.length > 0 ? stageTexts : [];

    chatProgressHeartbeatTimer = setInterval(() => {

      if (currentPct < maxPct) {

        const step = Math.max(0.6, (maxPct - currentPct) * 0.14);

        currentPct = Math.min(maxPct, currentPct + step);

        const rounded = Math.round(currentPct);

        if (el.progressPercent) el.progressPercent.textContent = `${rounded}%`;

        if (el.progressBarFill) el.progressBarFill.style.width = `${rounded}%`;

      }

      if (stages.length > 0 && el.statusTicker) {

        stageIdx = (stageIdx + 1) % stages.length;

        el.statusTicker.textContent = stages[stageIdx];

      }

    }, 900);

  }



  function stopChatProgressHeartbeat() {

    if (chatProgressHeartbeatTimer) {

      clearInterval(chatProgressHeartbeatTimer);

      chatProgressHeartbeatTimer = null;

    }

  }



  const chatStreamMetrics = {
    total: 0,
    processed: 0,
    failed: 0,
    noChat: 0,
    membersOnly: 0,
  };

  function updateChatStreamMetricsUI() {
    if (el.countChatTotalStreams) el.countChatTotalStreams.textContent = chatStreamMetrics.total;
    if (el.countChatProcessed) el.countChatProcessed.textContent = chatStreamMetrics.processed;
    if (el.countChatFailed) el.countChatFailed.textContent = chatStreamMetrics.failed;
    if (el.countChatNoChat) el.countChatNoChat.textContent = chatStreamMetrics.noChat;
    if (el.countChatMembersOnly) el.countChatMembersOnly.textContent = chatStreamMetrics.membersOnly;
  }

  function setProgress(percent, title, ticker, extracted = 0, unique = 0, events = 0) {

    if (!el.processingCard) return;

    el.processingCard.style.display = 'block';

    if (percent < 100 && !chatElapsedTimer) {

      startChatElapsedTimer();

    } else if (percent >= 100) {

      stopChatProgressHeartbeat();

      stopChatElapsedTimer();

    }

    if (el.progressPercent) el.progressPercent.textContent = `${Math.round(percent)}%`;

    if (el.progressBarFill) el.progressBarFill.style.width = `${percent}%`;

    if (el.statusTitle) el.statusTitle.textContent = title;

    if (el.statusTicker) el.statusTicker.textContent = ticker;

    if (el.countExtracted) el.countExtracted.textContent = extracted.toLocaleString();

    if (el.countUnique) el.countUnique.textContent = unique.toLocaleString();

    if (el.countEvents) el.countEvents.textContent = events.toLocaleString();



    if (percent >= 100 && el.progressActions) {

      el.progressActions.style.display = 'block';

    } else if (el.progressActions) {

      el.progressActions.style.display = 'none';

    }

  }



  function hideProgress(options = {}) {

    stopChatProgressHeartbeat();

    stopChatElapsedTimer();

    const keepBatchCards = !options.force && chatStreamMetrics.total > 1;

    if (!keepBatchCards) {

      if (el.processingCard) el.processingCard.style.display = 'none';

      if (el.chatStreamMetricsGrid) el.chatStreamMetricsGrid.style.display = 'none';

      const auditBox = document.getElementById('chatStreamAuditBox');

      if (auditBox) auditBox.style.display = 'none';

    } else {

      if (el.processingCard) el.processingCard.style.display = 'block';

      if (el.chatStreamMetricsGrid) el.chatStreamMetricsGrid.style.display = 'grid';

      const auditBox = document.getElementById('chatStreamAuditBox');

      if (auditBox) auditBox.style.display = 'block';

    }

  }



  function maybeAutoOpenRechargeModal(ckpt) {

    if (!ckpt) return;

    const auth = window.TubeMetrixAuth;

    if (!auth?.isLoggedIn?.()) return;

    const bal = auth.getCreditsBalance?.() ?? 0;

    const isComments = ckpt.kind === 'comments_overflow';

    const freeLeft = isComments
      ? (auth.getFreeCommentsRemaining?.() ?? 0)
      : (auth.getFreeLiveChatsRemaining?.() ?? 0);

    if (bal > 0) return;

    if (ckpt.pauseReason !== 'credits_exhausted' && freeLeft > 0) return;

    const perCreditUnit = isComments ? 1000 : 3000;

    const remStreams = Array.isArray(ckpt.remainingVids) ? ckpt.remainingVids.length : 0;

    const tailCredits = Math.ceil((ckpt.lockedTail?.length || 0) / perCreditUnit);

    const serverCredits = ckpt.hasMoreOnServer

      ? (ckpt.requestedLimit

          ? Math.max(1, Math.ceil((ckpt.requestedLimit - (ckpt.unlockedOnStream || 0)) / perCreditUnit))

          : 1)

      : 0;

    const neededCredits = Math.max(1, remStreams + Math.max(tailCredits, serverCredits));



    let subtitle = 'Your Credits reached 0 CR mid-run, so remaining work is safely paused. Recharge Credits below to resume!';

    if (ckpt.kind === 'comments_overflow') {

      subtitle = `Downloaded ${(ckpt.unlockedOnStream || 0).toLocaleString()} comments cleanly before hitting 0 CR. Recharge Credits below and click Resume to unlock more!`;

    } else if (remStreams > 0) {

      subtitle = `Credits finished (${ckpt.completedVids?.length || 0} of ${ckpt.totalPlannedStreams || remStreams} streams completed, ${remStreams} queued). Recharge Credits below to resume!`;

    } else {

      subtitle = `Unlocked ${(ckpt.unlockedOnStream || 0).toLocaleString()} live chat messages cleanly before reaching 0 CR. Recharge Credits below to unlock the rest!`;

    }

    auth.openCreditsModal?.(subtitle, { neededCredits });

  }



  // Option A: Single Stream Live Chat

  // ── Level A: Credit Guard, Pause/Resume & Locked Tail Closure ──

  const CHAT_PAUSE_CKPT_KEY = 'chats_pause_v1';

  let activeChatPauseRequested = false;

  let isChatExtractionRunning = false;

  let currentChatCheckpoint = null;

  let chatCheckpointEpoch = 0;



  function aggregateMessagesIntoStats(messagesList, streamIdHint = 'stream_chat') {

    const msgs = Array.isArray(messagesList) ? messagesList : [];

    const uniqueChatters = new Set();

    const userMsgCounts = {};

    let totalSc = 0;

    let totalMem = 0;

    let totalJewels = 0;



    msgs.forEach((m, idx) => {

      m.idx = idx + 1;

      if (m.author) {

        uniqueChatters.add(m.author);

        userMsgCounts[m.author] = (userMsgCounts[m.author] || 0) + 1;

      }

      if (m.event_type === 'SUPERCHAT' || m.event_type === 'STICKER') totalSc++;

      else if (m.event_type === 'MEMBERSHIP' || m.event_type === 'GIFT') totalMem++;

      else if (m.event_type === 'JEWELS') totalJewels++;

    });



    const topChatters = Object.entries(userMsgCounts)

      .map(([author, count]) => ({ author, count }))

      .sort((a, b) => b.count - a.count)

      .slice(0, 25);



    return {

      stream_id: streamIdHint,

      total_messages: msgs.length,

      unique_chatters: uniqueChatters.size,

      superchats_count: totalSc,

      memberships_count: totalMem,

      jewels_count: totalJewels,

      events_count: totalSc + totalMem + totalJewels,

      top_chatters: topChatters,

      messages: msgs,

    };

  }



  function updateChatLiveCreditBar(visible, noteText = '') {

    if (!el.chatLiveCreditBar) return;

    if (!visible) {

      el.chatLiveCreditBar.style.display = 'none';

      return;

    }

    el.chatLiveCreditBar.style.display = 'flex';

    const bal = window.TubeMetrixAuth?.getCreditsBalance

      ? window.TubeMetrixAuth.getCreditsBalance()

      : 0;

    if (el.chatLiveCreditPill) {

      el.chatLiveCreditPill.innerHTML = `💎 Credits Left: <strong>${bal} CR</strong>`;

      el.chatLiveCreditPill.classList.toggle('low', bal <= 1);

    }

    if (el.chatLiveMeterNote && noteText) {

      el.chatLiveMeterNote.textContent = noteText;

    }

    if (el.pauseChatBatchBtn) {

      el.pauseChatBatchBtn.disabled = Boolean(activeChatPauseRequested);

      el.pauseChatBatchBtn.textContent = activeChatPauseRequested

        ? '⏳ Stopping after current stream...'

        : '⏸ Pause & Save';

    }

  }



  function chatsBeforeUnloadHandler(e) {

    if (!isChatExtractionRunning) return;

    e.preventDefault();

    e.returnValue = 'Extraction is still running. Completed progress is saved, closing now may interrupt the active fetch.';

    return e.returnValue;

  }



  function setChatRunningFlag(running) {

    isChatExtractionRunning = Boolean(running);

    if (isChatExtractionRunning) {

      window.addEventListener('beforeunload', chatsBeforeUnloadHandler);

    } else {

      window.removeEventListener('beforeunload', chatsBeforeUnloadHandler);

    }

  }



  function renderChatCloudBadge(sectionType = 'chats', status = 'idle', backupId = '') {

    const hostSection = sectionType === 'comments' ? el.resultsCommentsSection : el.resultsChatSection;

    if (!hostSection) return;

    const badgeId = sectionType === 'comments' ? 'commentsCloudStatusBadge' : 'chatsCloudStatusBadge';

    let badge = document.getElementById(badgeId);

    if (!badge) {

      badge = document.createElement('div');

      badge.id = badgeId;

      badge.className = 'tm-cloud-status-host';

      hostSection.prepend(badge);

    }

    if (!status || status === 'idle') {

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

    badge.style.marginBottom = '14px';

    badge.innerHTML = `<button type="button" class="tm-cloud-saved-pill" data-backup-id="${escapeHtml(backupId)}" title="Open My Cloud Backups & Recovery">${escapeHtml(labelMap[status] || labelMap.completed)}</button>`;

    const btn = badge.querySelector('.tm-cloud-saved-pill');

    if (btn) {

      btn.addEventListener('click', () => window.TubeMetrixBackups?.openBackupsModal?.());

    }

  }



  async function saveChatCheckpoint(ckpt, { allowGuest = false } = {}) {

    chatCheckpointEpoch++;

    currentChatCheckpoint = ckpt || null;

    if (!ckpt || !window.TubeMetrixAuth?.checkpoints) {

      renderChatLimitAndResumeBanners();

      return;

    }

    await window.TubeMetrixAuth.checkpoints.save(CHAT_PAUSE_CKPT_KEY, ckpt, { allowGuest });

    renderChatLimitAndResumeBanners();

  }



  async function clearChatCheckpoint() {

    chatCheckpointEpoch++;

    currentChatCheckpoint = null;

    if (window.TubeMetrixAuth?.checkpoints) {

      await window.TubeMetrixAuth.checkpoints.clear(CHAT_PAUSE_CKPT_KEY);

    }

    renderChatLimitAndResumeBanners();

  }



  window.__tmRestoreCloudBackup = async function tmRestoreChatCloudBackup({ action, backup, payload }) {

    if (!payload) return;

    const isComments =

      backup?.toolKind === 'comments' ||

      payload.kind === 'comments_overflow' ||

      Array.isArray(payload.comments);



    if (action === 'open') {

      await clearChatCheckpoint();

      if (isComments) {

        switchMode('comments');

        state.lastExtractionType = 'comments';

        renderCommentsReport(payload);

        renderChatCloudBadge('comments', 'restored', backup?.id || '');

      } else {

        switchMode('single');

        state.lastExtractionType = 'chats';

        renderLiveChatReport(payload, payload.title || backup?.title || 'Cloud Backup');

        renderChatCloudBadge('chats', 'restored', backup?.id || '');

      }

      return;

    }



    if (action === 'resume') {

      const ckptWithId = { ...payload, cloudBackupId: backup?.id || payload.cloudBackupId || '' };

      if (isComments) {

        switchMode('comments');

        state.lastExtractionType = 'comments';

        await saveChatCheckpoint(ckptWithId, { allowGuest: false });

        if (Array.isArray(ckptWithId.unlockedMessages) && ckptWithId.unlockedMessages.length > 0) {

          renderCommentsReport(buildCommentsStatsFromList(ckptWithId.unlockedMessages, ckptWithId.streamId, ckptWithId.title));

          renderChatCloudBadge('comments', 'paused', ckptWithId.cloudBackupId);

        }

      } else {

        switchMode('single');

        state.lastExtractionType = 'chats';

        await saveChatCheckpoint(ckptWithId, { allowGuest: false });

        if (Array.isArray(ckptWithId.unlockedMessages) && ckptWithId.unlockedMessages.length > 0) {

          const aggregated = aggregateMessagesIntoStats(ckptWithId.unlockedMessages, ckptWithId.streamId || 'saved_stream');

          renderLiveChatReport(aggregated, ckptWithId.title || backup?.title || 'Saved Session');

          renderChatCloudBadge('chats', 'paused', ckptWithId.cloudBackupId);

        }

      }

      const bal = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;

      if (bal >= 1) {

        await handleResumeOrUnlockChatCheckpoint();

      } else {

        renderChatLimitAndResumeBanners();

        maybeAutoOpenRechargeModal(ckptWithId);

      }

    }

  };



  async function restoreSavedChatCheckpoint() {

    if (!window.TubeMetrixAuth?.checkpoints) return;

    if (await window.TubeMetrixBackups?.consumePendingRestoreIfReady?.(['chats', 'comments'])) {

      return;

    }

    const startEpoch = chatCheckpointEpoch;

    const saved = await window.TubeMetrixAuth.checkpoints.load(CHAT_PAUSE_CKPT_KEY);

    if (startEpoch !== chatCheckpointEpoch || isChatExtractionRunning) {

      return;

    }

    if (saved) {

      currentChatCheckpoint = saved;

      if (saved.kind === 'comments_overflow' && Array.isArray(saved.unlockedMessages) && saved.unlockedMessages.length > 0 && !state.commentsData) {

        state.lastExtractionType = 'comments';

        renderCommentsReport(buildCommentsStatsFromList(saved.unlockedMessages, saved.streamId, saved.title));

        renderChatLimitAndResumeBanners();

      } else if (Array.isArray(saved.unlockedMessages) && saved.unlockedMessages.length > 0 && !state.liveChatData) {

        const aggregated = aggregateMessagesIntoStats(saved.unlockedMessages, saved.streamId || 'saved_stream');

        renderLiveChatReport(aggregated, saved.title || 'Saved Session');

      } else {

        renderChatLimitAndResumeBanners();

      }

      return;

    }



    // Fallback cross-device cloud check when local IndexedDB has no saved checkpoint

    if (window.TubeMetrixBackups?.isEligible?.()) {

      try {

        const list = await window.TubeMetrixBackups.listBackups();

        const cloudPending = (list?.backups || []).find(

          (b) => (b.toolKind === 'chats' || b.toolKind === 'comments') && (b.status === 'in_progress' || b.status === 'paused') && b.hasResume

        );

        if (cloudPending && startEpoch === chatCheckpointEpoch && !isChatExtractionRunning) {

          const remotePayload = await window.TubeMetrixBackups.fetchResumePayload(cloudPending.id);

          if (remotePayload && startEpoch === chatCheckpointEpoch && !isChatExtractionRunning) {

            currentChatCheckpoint = { ...remotePayload, cloudBackupId: cloudPending.id };

            if (remotePayload.kind === 'comments_overflow' && Array.isArray(remotePayload.unlockedMessages) && remotePayload.unlockedMessages.length > 0 && !state.commentsData) {

              state.lastExtractionType = 'comments';

              renderCommentsReport(buildCommentsStatsFromList(remotePayload.unlockedMessages, remotePayload.streamId, remotePayload.title));

              renderChatCloudBadge('comments', 'paused', cloudPending.id);

              renderChatLimitAndResumeBanners();

            } else if (Array.isArray(remotePayload.unlockedMessages) && remotePayload.unlockedMessages.length > 0 && !state.liveChatData) {

              const aggregated = aggregateMessagesIntoStats(remotePayload.unlockedMessages, remotePayload.streamId || 'saved_stream');

              renderLiveChatReport(aggregated, remotePayload.title || cloudPending.title || 'Saved Session');

              renderChatCloudBadge('chats', 'paused', cloudPending.id);

            } else {

              renderChatLimitAndResumeBanners();

            }

            return;

          }

        }

      } catch (e) {

        console.warn('Cloud chat resume check failed:', e);

      }

    }



    currentChatCheckpoint = null;

    renderChatLimitAndResumeBanners();

  }



  function renderChatLimitAndResumeBanners() {

    const ckpt = currentChatCheckpoint;

    const hasLockedTail = Boolean(ckpt && Array.isArray(ckpt.lockedTail) && ckpt.lockedTail.length > 0);

    const hasContinuation = Boolean(ckpt && ckpt.hasMoreOnServer && ckpt.continuationToken);

    const hasRemainingStreams = Boolean(ckpt && Array.isArray(ckpt.remainingVids) && ckpt.remainingVids.length > 0);



    if (!ckpt || (!hasLockedTail && !hasContinuation && !hasRemainingStreams)) {

      if (el.chatResumeBanner) el.chatResumeBanner.style.display = 'none';

      if (el.chatCreditLimitBanner) el.chatCreditLimitBanner.style.display = 'none';

      if (el.commentsCreditLimitBanner) el.commentsCreditLimitBanner.style.display = 'none';

      return;

    }



    const isLoggedIn = window.TubeMetrixAuth?.isLoggedIn ? window.TubeMetrixAuth.isLoggedIn() : false;

    const bal = window.TubeMetrixAuth?.getCreditsBalance ? window.TubeMetrixAuth.getCreditsBalance() : 0;

    const isComments = ckpt.kind === 'comments_overflow';

    const freeLeft = isComments
      ? (window.TubeMetrixAuth?.getFreeCommentsRemaining ? window.TubeMetrixAuth.getFreeCommentsRemaining() : 0)
      : (window.TubeMetrixAuth?.getFreeLiveChatsRemaining ? window.TubeMetrixAuth.getFreeLiveChatsRemaining() : 0);

    const perCreditUnit = isComments ? 1000 : 3000;

    const lockedCount = hasLockedTail ? ckpt.lockedTail.length : 0;

    const remStreamsCount = hasRemainingStreams ? ckpt.remainingVids.length : 0;

    const creditsForLocked = Math.ceil(lockedCount / perCreditUnit);

    const totalEstimatedCredits = Math.max(hasContinuation ? 1 : 0, creditsForLocked + remStreamsCount);

    const unitNoun = isComments ? 'comments' : 'chats';

    const unitRuleDesc = isComments ? '1 Credit = 1,000 Comments' : '1 Credit = 3,000 Live Chats';

    const canContinueFree = Boolean(!hasRemainingStreams && !hasLockedTail && hasContinuation && ckpt.pauseReason === 'free_limit' && freeLeft > 0);



    let headline = '';

    let subtext = '';

    let primaryLabel = '';



    if ((hasLockedTail || hasContinuation) && hasRemainingStreams) {

      headline = hasLockedTail

        ? `⏸ Paused Mid-Stream (${ckpt.unlockedOnStream?.toLocaleString() || 0} of ${ckpt.lockedStreamTotal?.toLocaleString() || 0} chats shown • ${remStreamsCount} stream(s) waiting)`

        : `⏸ Paused Mid-Stream (${ckpt.unlockedOnStream?.toLocaleString() || 0} chats unlocked • More on stream + ${remStreamsCount} stream(s) waiting)`;

      subtext = hasLockedTail

        ? `${lockedCount.toLocaleString()} chat(s) locked on current stream + ${remStreamsCount} queued stream(s) remaining. Already unlocked data stays safely saved below.`

        : `Stopped cleanly at your available credit balance without wasting extra scraping time. Add credits or click Resume to continue.`;

    } else if (canContinueFree) {

      headline = `⏸ Paused — ${(ckpt.unlockedOnStream || 0).toLocaleString()} ${isComments ? 'Comments' : 'Live Chats'} Unlocked (${freeLeft.toLocaleString()} Free Left)`;

      subtext = `You still have ${freeLeft.toLocaleString()} free ${unitNoun} remaining in this week's pool. Click Resume to continue without spending Credits.`;

    } else if (ckpt.pauseReason === 'free_limit' && freeLeft === 0) {

      const limitStr = isComments ? '2,000/wk Comments' : '15,000/wk Live Chats';

      headline = `⚠️ Weekly Free Limit Reached (${limitStr}) — ${(ckpt.unlockedOnStream || 0).toLocaleString()} ${isComments ? 'Comments' : 'Chats'} Unlocked`;

      subtext = bal >= 1

        ? `Your weekly free quota is exhausted. You have ${bal} CR available — click "Continue with Credits" (${unitRuleDesc}) to extract the remaining ${unitNoun}, or dismiss to export what you have below.`

        : `Your weekly free quota is exhausted (${limitStr} used). Buy Credits (${unitRuleDesc}, packs from ₹49 / $2.99) to continue unlocking, or export your saved ${unitNoun} below.`;

    } else if (hasLockedTail) {

      headline = `🔒 Credit Limit Reached — Showing ${ckpt.unlockedOnStream?.toLocaleString() || 0} of ${ckpt.lockedStreamTotal?.toLocaleString() || 0} ${isComments ? 'Comments' : 'Chats'}`;

      subtext = `${lockedCount.toLocaleString()} extra ${unitNoun} are safely held and need up to ${creditsForLocked} Credit(s) to unlock & export (${unitRuleDesc}).`;

    } else if (hasContinuation) {

      const capTag = (freeLeft === 0 && bal < 1)

        ? (isComments ? 'Weekly Free Limit Reached (2,000/wk)' : 'Weekly Free Limit Reached (15,000/wk)')

        : ckpt.pauseReason === 'free_limit'

          ? 'Weekly Free Limit Reached'

          : 'Credit Limit Reached';

      headline = `🔒 ${capTag} — Showing ${(ckpt.unlockedOnStream || 0).toLocaleString()} ${isComments ? 'Comments' : 'Chats'} (More Available)`;

      subtext = (freeLeft === 0 && bal < 1)

        ? `Your weekly free allowance is finished. Top up never-expiring Credits (${unitRuleDesc}) to continue without losing progress.`

        : `Stopped cleanly at your current allowance so zero extra ${unitNoun} were wasted. Click Continue with Credits or Buy Credits to proceed.`;

    } else {

      const doneCount = ckpt.completedVids?.length || 0;

      const totalPlanned = ckpt.totalPlannedStreams || (doneCount + remStreamsCount);

      const reasonBadge = ckpt.pauseReason === 'manual' ? 'Manually Paused' : 'Out of Credits';

      headline = `⏸ ${reasonBadge} at Stream #${doneCount} of ${totalPlanned}`;

      subtext = `${doneCount} stream(s) extracted and ready to inspect/export below. ${remStreamsCount} remaining stream(s) are safely checkpointed.`;

    }



    if (!isLoggedIn) {

      primaryLabel = '🔑 Sign In & Buy Credits to Unlock';

    } else if (canContinueFree) {

      primaryLabel = `▶ Continue with Free Quota (${freeLeft.toLocaleString()} Left)`;

    } else if (bal < 1) {

      primaryLabel = '💎 Buy Credits to Continue';

    } else if (ckpt.pauseReason === 'free_limit' && freeLeft === 0) {

      primaryLabel = `💎 Continue with Credits (${bal} CR Available)`;

    } else if (hasLockedTail && creditsForLocked > bal) {

      const unlockNowCount = bal * perCreditUnit;

      primaryLabel = `▶ Unlock +${unlockNowCount.toLocaleString()} More (${bal} CR)`;

    } else if (hasLockedTail) {

      primaryLabel = hasRemainingStreams

        ? `▶ Unlock ${lockedCount.toLocaleString()} & Resume (${totalEstimatedCredits} CR)`

        : `▶ Unlock Remaining ${lockedCount.toLocaleString()} (${creditsForLocked} CR)`;

    } else if (hasContinuation) {

      primaryLabel = hasRemainingStreams

        ? `▶ Unlock More & Resume Batch (${bal} CR available)`

        : `▶ Unlock Next Chunk (${bal} CR available)`;

    } else {

      primaryLabel = `▶ Resume from Stream #${(ckpt.completedVids?.length || 0) + 1} (${remStreamsCount} left • ${bal} CR available)`;

    }



    const bannerHtml = `

      <div class="tm-limit-banner-inner">

        <div class="tm-limit-info">

          <div class="tm-limit-headline">${escapeHtml(headline)}</div>

          <div class="tm-limit-sub">${escapeHtml(subtext)}</div>

          <div class="tm-limit-meta">

            <span>💎 Balance: <strong>${bal} CR</strong></span>

            ${lockedCount > 0 ? `<span>🔒 Locked: <strong>${lockedCount.toLocaleString()}</strong></span>` : ''}

            ${!lockedCount && hasContinuation ? '<span>⚡ Server Resume Ready</span>' : ''}

            ${remStreamsCount > 0 ? `<span>⏳ Queued Streams: <strong>${remStreamsCount}</strong></span>` : ''}

          </div>

        </div>

        <div class="tm-limit-actions">

          <button type="button" class="btn-resume-primary" data-tm-chat-action="resume">${escapeHtml(primaryLabel)}</button>

          ${(canContinueFree || (bal >= 1 && bal < totalEstimatedCredits)) ? '<button type="button" class="btn-resume-secondary" data-tm-chat-action="buy">💎 Buy Credits</button>' : ''}

          <button type="button" class="btn-resume-dismiss" data-tm-chat-action="dismiss" title="Discard saved task">✕ Dismiss</button>

        </div>

      </div>

    `;



    const showingChatResults = Boolean(

      ckpt.kind !== 'comments_overflow' &&

        state.liveChatData &&

        el.resultsChatSection &&

        el.resultsChatSection.style.display !== 'none'

    );

    const showingCommentsResults = Boolean(

      ckpt.kind === 'comments_overflow' &&

        state.commentsData &&

        el.resultsCommentsSection &&

        el.resultsCommentsSection.style.display !== 'none'

    );



    const bannerTargets = [

      { el: el.chatCreditLimitBanner, show: showingChatResults },

      { el: el.commentsCreditLimitBanner, show: showingCommentsResults },

      { el: el.chatResumeBanner, show: !showingChatResults && !showingCommentsResults },

    ];



    bannerTargets.forEach(({ el: bannerEl, show }) => {

      if (!bannerEl) return;

      if (!show) {

        bannerEl.style.display = 'none';

        return;

      }

      bannerEl.innerHTML = bannerHtml;

      bannerEl.style.display = 'block';

      bannerEl.querySelectorAll('[data-tm-chat-action]').forEach((btn) => {

        btn.addEventListener('click', async () => {

          const act = btn.getAttribute('data-tm-chat-action');

          if (act === 'resume') await handleResumeOrUnlockChatCheckpoint();

          else if (act === 'buy') window.TubeMetrixAuth?.openCreditsModal?.();

          else if (act === 'dismiss') await clearChatCheckpoint();

        });

      });

    });

  }



  async function checkChatOrCommentsDuplicate({ videoIds, toolKind, onRefetchFresh }) {

    const ids = [...new Set((Array.isArray(videoIds) ? videoIds : []).filter(Boolean))];

    if (!ids.length || !window.TubeMetrixBackups?.isEligible?.()) return false;

    try {

      const dup = await window.TubeMetrixBackups.findRecentDuplicates(ids, toolKind);

      if (dup && dup.backup) {

        window.TubeMetrixBackups.promptDuplicateModal({

          backup: dup.backup,

          matchedIds: dup.matchedIds,

          onUseBackup: () => window.TubeMetrixBackups.triggerBackupAction(dup.backup, 'open'),

          onRefetchFresh,

        });

        return true;

      }

    } catch (e) {

      console.warn('Duplicate check skipped:', e);

    }

    return false;

  }



  async function syncCloudChatOrCommentsBackup({

    backupId,

    toolKind,

    mode,

    title,

    status,

    completedCount,

    totalCount,

    itemsCount,

    streamKeys,

    resumePayload = null,

    reportData = null,

    isComments = false,

  }) {

    if (!window.TubeMetrixBackups?.isEligible?.() || !backupId) return false;

    const sectionType = isComments ? 'comments' : 'chats';

    const shouldZip = (status === 'completed' || status === 'paused') && reportData && itemsCount > 0;

    if (shouldZip) {

      renderChatCloudBadge(sectionType, 'saving', backupId);

    }

    const bundleFiles = shouldZip

      ? buildChatOrCommentsBundleFiles(reportData, isComments, title)

      : null;

    const isFinalState = status === 'completed' || status === 'paused';

    const savePromise = window.TubeMetrixBackups.queueBackupSave(

      {

        id: backupId,

        toolKind,

        mode,

        title,

        status,

        completedCount,

        totalCount,

        itemsCount,

        streamKeys,

        resumePayload: status === 'completed' ? null : resumePayload,

        bundleFiles,

      },

      { immediate: isFinalState }

    );

    if (isFinalState) {

      const saved = await savePromise;

      renderChatCloudBadge(

        sectionType,

        saved ? (status === 'completed' ? 'completed' : 'paused') : 'idle',

        backupId

      );

      return Boolean(saved);

    }

    return true;

  }



  async function handleResumeOrUnlockChatCheckpoint() {

    const ckpt = currentChatCheckpoint;

    if (!ckpt) return;



    if (window.TubeMetrixAuth?.whenReady) {

      await window.TubeMetrixAuth.whenReady();

    }



    if (!window.TubeMetrixAuth?.isLoggedIn()) {

      window.TubeMetrixAuth?.openAuthModal?.(

        'Sign in with Google and purchase Credits to unlock remaining messages or resume your queued streams.'

      );

      return;

    }



    let bal = window.TubeMetrixAuth.getCreditsBalance();

    const isCommentsResume = ckpt.kind === 'comments_overflow';

    const freeLeftNow = isCommentsResume
      ? (window.TubeMetrixAuth?.getFreeCommentsRemaining?.() ?? 0)
      : (window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0);

    const perCreditUnitResume = isCommentsResume ? 1000 : 3000;

    const canUseFreeContinuation = Boolean(

      (!Array.isArray(ckpt.lockedTail) || ckpt.lockedTail.length === 0) &&

        (!Array.isArray(ckpt.remainingVids) || ckpt.remainingVids.length === 0) &&

        ckpt.hasMoreOnServer &&

        ckpt.continuationToken &&

        ckpt.pauseReason === 'free_limit' &&

        freeLeftNow > 0

    );

    const resumeBackupId = ckpt.cloudBackupId || `${isCommentsResume ? 'comm' : 'chat'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (canUseFreeContinuation) {

      const authMode = isCommentsResume ? 'comments_free' : 'live_chat';
      const runAuthOk = await window.TubeMetrixAuth.authorizeRun?.(1, { mode: authMode, credits: 1, checkOnly: true });

      if (!runAuthOk) {

        renderChatLimitAndResumeBanners();

        return;

      }

      const runAuth = window.TubeMetrixAuth?.getLastRunAuth?.();

      const paidFreeCont = runAuth?.reason !== 'credits' && runAuth?.reason !== 'credits_preview';

      if (paidFreeCont) {

        const sliceCap = Math.min(freeLeftNow, 10000);
        setChatRunningFlag(true);

        setProgress(25, `Fetching Next Free ${isCommentsResume ? 'Comments' : 'Chats'} (Up to ${sliceCap.toLocaleString()})...`, `Streaming remaining weekly free allowance without spending Credits...`);

        try {

          const endpoint = isCommentsResume ? `${API_BASE}/fetch-comments` : `${API_BASE}/fetch-chat`;
          const includeRepliesOpt = !el.commIncludeRepliesCheck || Boolean(el.commIncludeRepliesCheck.checked);
          const payload = isCommentsResume
            ? { url: ckpt.streamId, max_comments: sliceCap, continuation_token: ckpt.continuationToken, include_replies: includeRepliesOpt }
            : { url: ckpt.streamId, max_messages: sliceCap, continuation_token: ckpt.continuationToken };

          const res = await fetchJsonWithRetry(endpoint, payload);

          if (!res.success || (!isCommentsResume && !res.data)) {

            throw new Error(res.message || res.error || 'Could not continue stream extraction.');

          }

          const rawItems = isCommentsResume ? (res.comments || []) : (res.data.messages || []);
          const rawNew = rawItems.map((m) => ({

            ...m,

            stream_id: m.stream_id || ckpt.streamId,

          }));

          let revealed = rawNew.slice(0, freeLeftNow);
          let tailRemainder = rawNew.slice(freeLeftNow);
          if (revealed.length > 0 && window.TubeMetrixAuth?.authorizeRun) {
            const okFreeResume = await window.TubeMetrixAuth.authorizeRun(revealed.length, { mode: authMode, count: revealed.length, silent: true });
            if (!okFreeResume) {
              revealed = [];
              tailRemainder = rawNew;
            }
          }

          const merged = [...(ckpt.unlockedMessages || []), ...revealed].map((m, idx) => ({

            ...m,

            idx: idx + 1,

          }));

          const nextFreeLeft = isCommentsResume
            ? (window.TubeMetrixAuth?.getFreeCommentsRemaining?.() ?? 0)
            : (window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0);

          bal = window.TubeMetrixAuth.getCreditsBalance();

          ckpt.cloudBackupId = resumeBackupId;

          ckpt.unlockedMessages = merged;

          ckpt.lockedTail = tailRemainder;

          ckpt.unlockedOnStream = merged.length;

          ckpt.continuationToken = res.continuation_token || '';

          ckpt.hasMoreOnServer = Boolean(ckpt.lockedTail.length === 0 && res.has_more && res.continuation_token);

          ckpt.pauseReason = 'free_limit';

          const stillHasMore = ckpt.lockedTail.length > 0 || ckpt.hasMoreOnServer;
          if (!stillHasMore) {

            await clearChatCheckpoint();

          } else {

            await saveChatCheckpoint(ckpt, { allowGuest: false });

          }

          setChatRunningFlag(false);

          hideProgress();

          if (isCommentsResume) {
            const midCommReport = buildCommentsStatsFromList(merged, ckpt.streamId, ckpt.title);
            renderCommentsReport(midCommReport);
          } else {
            const midReport = aggregateMessagesIntoStats(merged, ckpt.streamId || 'stream_chat');
            renderLiveChatReport(midReport, ckpt.title || 'Live Chat Report');
          }

          updateViewerSessionButton();

          renderChatLimitAndResumeBanners();

          window.refreshSingleQuotaBars?.();

          if (stillHasMore && nextFreeLeft === 0 && bal === 0) {

            maybeAutoOpenRechargeModal(ckpt);

          }

          return;

        } catch (err) {

          setChatRunningFlag(false);

          hideProgress();

          alert(`Continue Error: ${err.message}`);

          renderChatLimitAndResumeBanners();

          return;

        }

      }

      bal = window.TubeMetrixAuth.getCreditsBalance();

    }

    if (bal < 1) {

      const remCount = (Array.isArray(ckpt.remainingVids) ? ckpt.remainingVids.length : 0) +

        Math.max(ckpt.hasMoreOnServer ? 1 : 0, Math.ceil((ckpt.lockedTail?.length || 0) / perCreditUnitResume));

      window.TubeMetrixAuth?.openCreditsModal?.(

        `Your saved task needs at least ${Math.max(1, remCount)} Credit(s) to continue cleanly. Buy credits below — your unlocked progress is safely saved!`

      );

      return;

    }



    // Step 1A: Unlock any already-buffered in-memory tail first

    if (Array.isArray(ckpt.lockedTail) && ckpt.lockedTail.length > 0) {

      const creditsNeeded = Math.ceil(ckpt.lockedTail.length / perCreditUnitResume);

      const unlockRes = await window.TubeMetrixAuth.unlockRemainingChatCredits({

        streamId: ckpt.streamId || '',

        totalMessages: ckpt.lockedStreamTotal || ((ckpt.unlockedOnStream || 0) + ckpt.lockedTail.length),

        unlockedCount: ckpt.unlockedOnStream || 0,

        creditsNeeded,

        kind: isCommentsResume ? 'comments' : 'chats',

      });



      const added = Number(unlockRes?.addedMessageAllowance || (unlockRes?.deducted || 0) * perCreditUnitResume);

      if (added <= 0) {

        renderChatLimitAndResumeBanners();

        return;

      }



      const newlyUnlocked = ckpt.lockedTail.slice(0, added);

      const updatedMessages = [...(ckpt.unlockedMessages || []), ...newlyUnlocked].map((m, idx) => ({

        ...m,

        idx: idx + 1,

      }));

      const remainingTail = ckpt.lockedTail.slice(added);



      ckpt.cloudBackupId = resumeBackupId;

      ckpt.unlockedMessages = updatedMessages;

      ckpt.lockedTail = remainingTail;

      ckpt.unlockedOnStream = (ckpt.unlockedOnStream || 0) + newlyUnlocked.length;

      bal = window.TubeMetrixAuth.getCreditsBalance();



      const hasWorkLeft = remainingTail.length > 0 || ckpt.hasMoreOnServer || (ckpt.remainingVids && ckpt.remainingVids.length > 0);

      if (!hasWorkLeft) {

        await clearChatCheckpoint();

      } else {

        await saveChatCheckpoint(ckpt, { allowGuest: false });

      }



      if (ckpt.kind === 'comments_overflow') {

        const commReport = buildCommentsStatsFromList(updatedMessages, ckpt.streamId, ckpt.title);

        renderCommentsReport(commReport);

        renderChatLimitAndResumeBanners();

        await syncCloudChatOrCommentsBackup({

          backupId: resumeBackupId,

          toolKind: 'comments',

          mode: 'comments',

          title: ckpt.title || `Comments [${ckpt.streamId}]`,

          status: hasWorkLeft ? 'paused' : 'completed',

          completedCount: hasWorkLeft ? 0 : 1,

          totalCount: 1,

          itemsCount: updatedMessages.length,

          streamKeys: ckpt.streamId ? [ckpt.streamId] : [],

          resumePayload: hasWorkLeft ? ckpt : null,

          reportData: commReport,

          isComments: true,

        });

        if (hasWorkLeft && bal === 0) maybeAutoOpenRechargeModal(ckpt);

        return;

      }

      const refreshedReport = aggregateMessagesIntoStats(updatedMessages, ckpt.streamId || 'stream_chat');

      renderLiveChatReport(refreshedReport, ckpt.title || 'Live Chat Report');

      if (hasWorkLeft || (!ckpt.remainingVids || ckpt.remainingVids.length === 0)) {

        await syncCloudChatOrCommentsBackup({

          backupId: resumeBackupId,

          toolKind: 'chats',

          mode: ckpt.mode || 'single',

          title: ckpt.title || `Live Chat [${ckpt.streamId || 'Stream'}]`,

          status: hasWorkLeft ? 'paused' : 'completed',

          completedCount: ckpt.completedVids?.length || (hasWorkLeft ? 0 : 1),

          totalCount: ckpt.totalPlannedStreams || 1,

          itemsCount: updatedMessages.length,

          streamKeys: [...new Set([...(ckpt.completedVids || []), ...(ckpt.remainingVids || []), ckpt.streamId].filter(Boolean))],

          resumePayload: hasWorkLeft ? ckpt : null,

          reportData: { ...refreshedReport, title: ckpt.title || `Live Chat [${ckpt.streamId || 'Stream'}]` },

          isComments: false,

        });

      }

      if (hasWorkLeft && bal === 0) {

        maybeAutoOpenRechargeModal(ckpt);

      }

      if (remainingTail.length > 0 || (!ckpt.hasMoreOnServer && (!ckpt.remainingVids || ckpt.remainingVids.length === 0)) || bal < 1) {

        return;

      }

    }



    // Step 1B: Level B Server Continuation Unlock (fetch ONLY next affordable slice via cursor!)

    if (ckpt.hasMoreOnServer && ckpt.continuationToken && bal >= 1) {

      const isComments = ckpt.kind === 'comments_overflow';

      const maxSlice = Math.min(100000, bal * perCreditUnitResume);

      if (window.TubeMetrixAuth?.authorizeRun) {
        await window.TubeMetrixAuth.authorizeRun(1, {
          mode: isComments ? 'comments' : 'live_chat',
          credits: 1,
          forceCredits: true,
          checkOnly: true,
          silent: true,
        });
      }

      setChatRunningFlag(true);

      setProgress(25, `Unlocking Next ${isComments ? 'Comments' : 'Live Chat'} Chunk...`, `Streaming next up to ${maxSlice.toLocaleString()} items via cursor...`);



      try {

        if (isComments) {

          const reqMax = ckpt.requestedLimit

            ? Math.min(maxSlice, Math.max(1, ckpt.requestedLimit - (ckpt.unlockedOnStream || 0)))

            : maxSlice;

          const res = await fetchJsonWithRetry(`${API_BASE}/fetch-comments`, {

            url: ckpt.streamId,

            max_comments: reqMax,

            continuation_token: ckpt.continuationToken,

            include_replies: !el.commIncludeRepliesCheck || Boolean(el.commIncludeRepliesCheck.checked),

          });

          if (!res.success) {

            throw new Error(res.error || 'Failed to continue comments extraction.');

          }

          const newItems = res.comments || [];

          let allowedNew = newItems.length;

          if (newItems.length > 0 && window.TubeMetrixAuth?.unlockRemainingChatCredits) {

            const needCr = Math.ceil(newItems.length / 1000);

            const uRes = await window.TubeMetrixAuth.unlockRemainingChatCredits({

              streamId: ckpt.streamId,

              totalMessages: newItems.length,

              unlockedCount: 0,

              creditsNeeded: needCr,

              kind: 'comments',

              silent: true,

            });

            allowedNew = Math.min(newItems.length, Number(uRes?.addedMessageAllowance || 0));

          }

          const revealed = newItems.slice(0, allowedNew);

          const unrevealedTail = newItems.slice(allowedNew);

          const merged = [...(ckpt.unlockedMessages || []), ...revealed];

          ckpt.cloudBackupId = resumeBackupId;

          ckpt.unlockedMessages = merged;

          ckpt.lockedTail = unrevealedTail;

          ckpt.unlockedOnStream = (ckpt.unlockedOnStream || 0) + revealed.length;

          ckpt.continuationToken = res.continuation_token || '';

          const reachedRequested = ckpt.requestedLimit ? ckpt.unlockedOnStream >= ckpt.requestedLimit : false;

          ckpt.hasMoreOnServer = Boolean(!reachedRequested && res.has_more && res.continuation_token && unrevealedTail.length === 0);

          bal = window.TubeMetrixAuth.getCreditsBalance();

          const hasLeft = Boolean(ckpt.hasMoreOnServer || unrevealedTail.length > 0);

          if (!hasLeft) {

            await clearChatCheckpoint();

          } else {

            await saveChatCheckpoint(ckpt, { allowGuest: false });

          }

          setChatRunningFlag(false);

          hideProgress();

          const commReport = buildCommentsStatsFromList(merged, ckpt.streamId, ckpt.title);

          renderCommentsReport(commReport);

          renderChatLimitAndResumeBanners();

          await syncCloudChatOrCommentsBackup({

            backupId: resumeBackupId,

            toolKind: 'comments',

            mode: 'comments',

            title: ckpt.title || `Comments [${ckpt.streamId}]`,

            status: hasLeft ? 'paused' : 'completed',

            completedCount: hasLeft ? 0 : 1,

            totalCount: 1,

            itemsCount: merged.length,

            streamKeys: ckpt.streamId ? [ckpt.streamId] : [],

            resumePayload: hasLeft ? ckpt : null,

            reportData: commReport,

            isComments: true,

          });

          if (hasLeft && bal === 0) {

            maybeAutoOpenRechargeModal(ckpt);

          }

          return;

        }



        const res = await fetchJsonWithRetry(`${API_BASE}/fetch-chat`, {

          url: ckpt.streamId,

          max_messages: maxSlice,

          continuation_token: ckpt.continuationToken,

        });

        if (!res.success || !res.data) {

          throw new Error(res.message || 'Could not continue stream extraction.');

        }



        const newMsgs = (res.data.messages || []).map((m) => ({

          ...m,

          stream_id: m.stream_id || ckpt.streamId,

        }));

        let allowedNew = newMsgs.length;

        if (newMsgs.length > 0 && window.TubeMetrixAuth?.unlockRemainingChatCredits) {

          const needCr = Math.ceil(newMsgs.length / 3000);

          const uRes = await window.TubeMetrixAuth.unlockRemainingChatCredits({

            streamId: ckpt.streamId,

            totalMessages: newMsgs.length,

            unlockedCount: 0,

            creditsNeeded: needCr,

            silent: true,

          });

          allowedNew = Math.min(newMsgs.length, Number(uRes?.addedMessageAllowance || 0));

        }



        const revealed = newMsgs.slice(0, allowedNew);

        const unrevealedTail = newMsgs.slice(allowedNew);

        const merged = [...(ckpt.unlockedMessages || []), ...revealed].map((m, idx) => ({

          ...m,

          idx: idx + 1,

        }));



        ckpt.cloudBackupId = resumeBackupId;

        ckpt.unlockedMessages = merged;

        ckpt.lockedTail = unrevealedTail;

        ckpt.unlockedOnStream = (ckpt.unlockedOnStream || 0) + revealed.length;

        ckpt.continuationToken = res.continuation_token || '';

        ckpt.hasMoreOnServer = Boolean(res.has_more && res.continuation_token && unrevealedTail.length === 0);



        const stillHasCurrentStream = ckpt.lockedTail.length > 0 || ckpt.hasMoreOnServer;

        bal = window.TubeMetrixAuth.getCreditsBalance();

        if (!stillHasCurrentStream && (!ckpt.remainingVids || ckpt.remainingVids.length === 0)) {

          await clearChatCheckpoint();

        } else {

          await saveChatCheckpoint(ckpt, { allowGuest: false });

        }



        setChatRunningFlag(false);

        hideProgress();

        const midReport = aggregateMessagesIntoStats(merged, ckpt.streamId || 'stream_chat');

        renderLiveChatReport(midReport, ckpt.title || 'Live Chat Report');

        updateViewerSessionButton();



        if (stillHasCurrentStream || !ckpt.remainingVids || ckpt.remainingVids.length === 0 || bal < 1) {

          const hasBatchRem = Boolean(stillHasCurrentStream || (ckpt.remainingVids?.length || 0) > 0);

          await syncCloudChatOrCommentsBackup({

            backupId: resumeBackupId,

            toolKind: 'chats',

            mode: ckpt.mode || 'single',

            title: ckpt.title || `Live Chat [${ckpt.streamId || 'Stream'}]`,

            status: hasBatchRem ? 'paused' : 'completed',

            completedCount: ckpt.completedVids?.length || (hasBatchRem ? 0 : 1),

            totalCount: ckpt.totalPlannedStreams || 1,

            itemsCount: merged.length,

            streamKeys: [...new Set([...(ckpt.completedVids || []), ...(ckpt.remainingVids || []), ckpt.streamId].filter(Boolean))],

            resumePayload: hasBatchRem ? ckpt : null,

            reportData: { ...midReport, title: ckpt.title || 'Live Chat Report' },

            isComments: false,

          });

          if (hasBatchRem && bal === 0) {

            maybeAutoOpenRechargeModal(ckpt);

          }

          return;

        }

      } catch (err) {

        setChatRunningFlag(false);

        hideProgress();

        alert(`Resume Error: ${err.message}`);

        renderChatLimitAndResumeBanners();

        return;

      }

    }



    // Step 2: Continue remaining queued streams

    if (Array.isArray(ckpt.remainingVids) && ckpt.remainingVids.length > 0) {

      if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';

      const remainingQueue = [...ckpt.remainingVids];

      const aggregatedData = await batchExtractChatMessages(remainingQueue, {

        mode: ckpt.mode || 'batch',

        paidByCredits: true,

        title: ckpt.title || 'Resumed Batch Extraction',

        initialMessages: ckpt.unlockedMessages || [],

        completedBefore: ckpt.completedVids || [],

        totalPlannedStreams: ckpt.totalPlannedStreams || ((ckpt.completedVids?.length || 0) + remainingQueue.length),

        cloudBackupId: resumeBackupId,

      });

      hideProgress();

      updateChatLiveCreditBar(false);

      renderLiveChatReport(aggregatedData, ckpt.title || 'Resumed Batch Extraction');

      if (aggregatedData.cloudStatus) {

        renderChatCloudBadge('chats', aggregatedData.cloudStatus, aggregatedData.cloudBackupId || resumeBackupId);

      }

      updateViewerSessionButton();

      maybeAutoOpenRechargeModal(currentChatCheckpoint);

    }

  }



  async function startSingleChatExtraction(options = {}) {

    const raw = el.chatSingleUrlInput.value.trim();

    const smartTarget = extractCommentTargetId(raw);

    if (smartTarget.kind === 'community_post') {

      hideSmartDetectBanners();

      if (el.commentsUrlInput) el.commentsUrlInput.value = raw;

      switchMode('comments');

      updateCommentsCostPreview();

      renderSmartDetectBanner(el.commSmartDetectBar, {

        title: 'Community Post URL detected — switched to Comments Mode',

        sub: 'Extracting Community Post comments cleanly...',

      });

      return startCommentsDownload(options);

    }

    const smartPlaylistId = extractPlaylistIdFromInput(raw);

    const vid = extractVideoId(raw);

    if (!vid && smartPlaylistId) {

      hideSmartDetectBanners();

      switchMode('multi');

      importPlaylistUrlsToChatQueue(raw);

      return;

    }

    if (!vid) {

      alert('Please enter a valid YouTube Live Stream URL, Video, Shorts, Community Post, or Playlist link.');

      return;

    }

    hideSmartDetectBanners();
    hideProgress({ force: true });
    chatStreamMetrics.total = 1;
    const auditBoxEl = document.getElementById('chatStreamAuditBox');
    if (auditBoxEl) auditBoxEl.style.display = 'none';

    if (!options?.skipDupCheck) {

      const dupHandled = await checkChatOrCommentsDuplicate({

        videoIds: [vid],

        toolKind: 'chats',

        onRefetchFresh: () => startSingleChatExtraction({ skipDupCheck: true }),

      });

      if (dupHandled) return;

    }

    if (window.TubeMetrixAuth) {

      if (typeof window.TubeMetrixAuth.authorizeRun === 'function') {

        if (!(await window.TubeMetrixAuth.authorizeRun(1, { mode: 'live_chat', credits: 1, checkOnly: true }))) return;

      } else if (typeof window.TubeMetrixAuth.checkQuota === 'function') {

        if (!window.TubeMetrixAuth.checkQuota(1, { mode: 'live_chat' })) return;

      }

    }

    const runAuth = window.TubeMetrixAuth?.getLastRunAuth ? window.TubeMetrixAuth.getLastRunAuth() : null;

    let paidByCredits = runAuth?.reason === 'credits' || runAuth?.reason === 'credits_preview';
    const startedWithFreePool = !paidByCredits && (window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0) > 0;

    const runBackupId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;



    el.startChatSingleBtn.disabled = true;

    setChatRunningFlag(true);

    activeChatPauseRequested = false;

    renderChatCloudBadge('chats', 'idle');

    updateChatLiveCreditBar(false);

    if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';

    if (el.labelExtracted) el.labelExtracted.textContent = 'Extracted Messages';

    setProgress(15, `Connecting to Stream [${vid}]...`, 'Connecting to YouTube live stream chat engine...');



    try {

      setProgress(25, `Extracting Live Chat Replay...`, startedWithFreePool
        ? 'Streaming live chat replay & deducting only exact messages from your 15,000/wk free pool...'
        : 'Streaming live chat replay cleanly with Credits (1 CR = 3,000 chats)...');

      const freeLeftBeforeChunk = window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0;
      const remBalAfterBase = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;
      const maxFetch = startedWithFreePool
        ? Math.min(FREE_LIVE_CHAT_LIMIT, Math.max(1, freeLeftBeforeChunk))
        : (window.TubeMetrixAuth ? Math.min(200000, Math.max(3000, remBalAfterBase * 3000)) : FREE_LIVE_CHAT_LIMIT);

      if (startedWithFreePool) {
        updateChatLiveCreditBar(true, `Metered Free Pool: ${freeLeftBeforeChunk.toLocaleString()} / 15,000 live chats left this week`);
      } else if (maxFetch > 3000) {
        updateChatLiveCreditBar(true, 'Continuous credit extraction active • 1 CR per 3,000 live chats');
      }

      startChatProgressHeartbeat(25, 88, [

        `Connecting to YouTube live chat replay (${vid})...`,

        `Fetching full live chat replay smoothly without mid-run popups...`,

        'Parsing Superchats, Memberships, Jewels & active chatters...'

      ]);

      let streamTitle = `Live Stream [${vid}]`;
      let unlockedMessages = [];
      let lockedTail = [];
      let lastResData = null;
      let resElapsed = 0.5;
      let continuationToken = '';
      let hasServerMore = false;
      let remainingAllowance = 0;
      let userManuallyPaused = false;

      let chunkIdx = 0;
      let nextToken = '';
      let keepFetching = true;

      while (keepFetching && unlockedMessages.length < maxFetch) {
        if (activeChatPauseRequested) {
          userManuallyPaused = true;
          hasServerMore = Boolean(nextToken);
          continuationToken = nextToken;
          break;
        }

        const chunkLimit = Math.min(10000, maxFetch - unlockedMessages.length);
        const payload = { url: vid, max_messages: chunkLimit };
        if (chunkIdx > 0 && nextToken) {
          payload.continuation_token = nextToken;
        }

        if (chunkIdx > 0 && window.TubeMetrixAuth && !window.TubeMetrixAuth.getRenderToken?.()) {
          await window.TubeMetrixAuth.authorizeRun?.(1, {
            mode: 'live_chat',
            credits: 1,
            forceCredits: paidByCredits,
            checkOnly: true,
            silent: true,
          });
        }

        const res = await fetchJsonWithRetry(`${API_BASE}/fetch-chat`, payload, 1, { authMode: 'live_chat' });

        if (!res.success || !res.data) {
          if (chunkIdx === 0) {
            throw new Error(res.message || 'No live chat replay was found or chat is disabled for this stream.');
          }
          break;
        }

        if (res.title) streamTitle = res.title;
        if (chunkIdx === 0) lastResData = res.data;
        resElapsed = (chunkIdx === 0 ? 0 : resElapsed) + (res.elapsed_sec || 0);

        const chunkMsgs = (res.data.messages || []).map((m) => ({
          ...m,
          stream_id: m.stream_id || vid,
          stream_title: m.stream_title || streamTitle,
        }));

        if (!chunkMsgs.length) {
          hasServerMore = false;
          continuationToken = '';
          break;
        }

        let allowedInChunk = 0;
        if (startedWithFreePool) {
          allowedInChunk = Math.min(chunkMsgs.length, Math.max(0, maxFetch - unlockedMessages.length));
          if (allowedInChunk > 0 && window.TubeMetrixAuth && typeof window.TubeMetrixAuth.authorizeRun === 'function') {
            const fOk = await window.TubeMetrixAuth.authorizeRun(allowedInChunk, {
              mode: 'live_chat',
              count: allowedInChunk,
              silent: true,
            });
            if (!fOk) {
              if (chunkIdx === 0) {
                throw new Error('Quota verification failed before unlocking live chat messages.');
              }
              lockedTail = chunkMsgs;
              continuationToken = '';
              hasServerMore = false;
              keepFetching = false;
              break;
            }
            const remFreeNow = window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0;
            updateChatLiveCreditBar(true, `Metered Free Pool: ${remFreeNow.toLocaleString()} / 15,000 live chats left this week`);
          }
        } else {
          // Paid Credits path: deduct 1 CR ONLY after confirming live chat exists on chunk 0
          if (chunkIdx === 0 && remainingAllowance === 0) {
            if (window.TubeMetrixAuth && typeof window.TubeMetrixAuth.authorizeRun === 'function') {
              const baseOk = await window.TubeMetrixAuth.authorizeRun(1, {
                mode: 'live_chat',
                credits: 1,
                forceCredits: true,
                silent: true,
              });
              if (!baseOk) {
                throw new Error('Quota verification failed before unlocking live chat messages.');
              }
              paidByCredits = true;
              remainingAllowance += 3000;
            } else {
              remainingAllowance = 3000;
            }
          }

          while (chunkMsgs.length > remainingAllowance && (window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0) > 0 && window.TubeMetrixAuth?.unlockRemainingChatCredits) {
            const uncovered = chunkMsgs.length - remainingAllowance;
            const needCr = Math.ceil(uncovered / 3000);
            const uRes = await window.TubeMetrixAuth.unlockRemainingChatCredits({
              streamId: vid,
              totalMessages: unlockedMessages.length + chunkMsgs.length,
              unlockedCount: unlockedMessages.length + remainingAllowance,
              creditsNeeded: needCr,
              silent: true,
            });
            const added = Number(uRes?.addedMessageAllowance || (uRes?.deducted || 0) * 3000);
            if (added <= 0) break;
            remainingAllowance += added;
            updateChatLiveCreditBar(true, `Credits unlocked seamlessly • ${(unlockedMessages.length + remainingAllowance).toLocaleString()} chat capacity`);
          }

          allowedInChunk = Math.min(chunkMsgs.length, remainingAllowance);
          remainingAllowance = Math.max(0, remainingAllowance - allowedInChunk);
        }

        const baseOffset = unlockedMessages.length;
        const chunkUnlocked = chunkMsgs.slice(0, allowedInChunk).map((m, idx) => ({
          ...m,
          idx: baseOffset + idx + 1,
        }));

        unlockedMessages.push(...chunkUnlocked);
        lockedTail = chunkMsgs.slice(allowedInChunk);

        nextToken = res.continuation_token || '';
        continuationToken = lockedTail.length === 0 && res.has_more && nextToken ? nextToken : '';
        hasServerMore = Boolean(continuationToken);
        const canContinueMore = startedWithFreePool
          ? ((window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0) > 0 && unlockedMessages.length < maxFetch)
          : ((window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0) > 0 || remainingAllowance > 0);
        keepFetching = Boolean(!activeChatPauseRequested && hasServerMore && lockedTail.length === 0 && canContinueMore);
        chunkIdx++;

        if (activeChatPauseRequested && hasServerMore) {
          userManuallyPaused = true;
        }

        if (keepFetching && unlockedMessages.length < maxFetch && window.TubeMetrixBackups?.isEligible?.()) {
          const incCkpt = {
            kind: 'single_overflow',
            mode: 'single',
            cloudBackupId: runBackupId,
            title: streamTitle,
            streamId: vid,
            unlockedMessages: [...unlockedMessages],
            lockedTail: [],
            continuationToken,
            hasMoreOnServer: true,
            unlockedOnStream: unlockedMessages.length,
            remainingVids: [],
            completedVids: [vid],
            totalPlannedStreams: 1,
            pauseReason: 'interrupted',
          };
          window.TubeMetrixAuth?.checkpoints?.save(CHAT_PAUSE_CKPT_KEY, incCkpt, { allowGuest: false });
          syncCloudChatOrCommentsBackup({
            backupId: runBackupId,
            toolKind: 'chats',
            mode: 'single',
            title: streamTitle,
            status: 'in_progress',
            completedCount: 0,
            totalCount: 1,
            itemsCount: unlockedMessages.length,
            streamKeys: [vid],
            resumePayload: incCkpt,
            isComments: false,
          });
        }
      }

      stopChatProgressHeartbeat();

      if (unlockedMessages.length === 0) {
        throw new Error('No live chat replay was found or chat is disabled for this stream.');
      }

      state.lastExtractionType = 'chats';
      const isPausedCapped = lockedTail.length > 0 || hasServerMore;
      const totalFetchedKnown = unlockedMessages.length + lockedTail.length;
      const visibleReport = (isPausedCapped || chunkIdx > 1 || !lastResData)
        ? aggregateMessagesIntoStats(unlockedMessages, vid)
        : {
            ...lastResData,
            stream_id: lastResData.stream_id || vid,
            total_messages: unlockedMessages.length,
            messages: unlockedMessages,
          };
      visibleReport.title = streamTitle;

      const freeLeftAfter = window.TubeMetrixAuth?.getFreeLiveChatsRemaining?.() ?? 0;
      const balAfterRun = window.TubeMetrixAuth?.getCreditsBalance?.() ?? remBalAfterBase;
      const ckptSnapshot = {
        kind: 'single_overflow',
        mode: 'single',
        cloudBackupId: runBackupId,
        title: streamTitle,
        streamId: vid,
        unlockedMessages,
        lockedTail,
        continuationToken: hasServerMore ? continuationToken : '',
        hasMoreOnServer: hasServerMore,
        lockedStreamTotal: lockedTail.length > 0 ? totalFetchedKnown : null,
        unlockedOnStream: unlockedMessages.length,
        remainingVids: [],
        completedVids: [vid],
        totalPlannedStreams: 1,
        pauseReason: userManuallyPaused ? 'manual' : (startedWithFreePool ? 'free_limit' : 'credits_exhausted'),
      };

      if (isPausedCapped) {
        await saveChatCheckpoint(ckptSnapshot, { allowGuest: !paidByCredits });
      } else {
        await clearChatCheckpoint();
      }

      const statusTicker = userManuallyPaused
        ? `Paused cleanly by user at ${unlockedMessages.length.toLocaleString()} messages`
        : lockedTail.length > 0
          ? `Unlocked ${unlockedMessages.length.toLocaleString()} of ${totalFetchedKnown.toLocaleString()} messages (allowance limit reached)`
          : hasServerMore
            ? `Unlocked ${unlockedMessages.length.toLocaleString()} messages (allowance reached — recharge to fetch remaining)`
            : `Processed ${visibleReport.total_messages} messages in ${(resElapsed || 0.5).toFixed(1)}s`;

      setProgress(
        100,
        userManuallyPaused ? 'Paused by User' : (isPausedCapped ? 'Allowance Limit Reached!' : 'Complete!'),
        statusTicker,
        visibleReport.total_messages,
        visibleReport.unique_chatters,
        visibleReport.events_count
      );

      setTimeout(async () => {
        hideProgress();
        renderLiveChatReport(visibleReport, streamTitle);
        updateViewerSessionButton();
        renderChatLimitAndResumeBanners();
        window.refreshSingleQuotaBars?.();
        if (!userManuallyPaused && isPausedCapped && freeLeftAfter === 0 && balAfterRun === 0) {
          maybeAutoOpenRechargeModal(currentChatCheckpoint);
        }

        if (visibleReport.total_messages > 0 && window.TubeMetrixBackups?.isEligible?.()) {

          await syncCloudChatOrCommentsBackup({

            backupId: runBackupId,

            toolKind: 'chats',

            mode: 'single',

            title: streamTitle,

            status: isPausedCapped ? 'paused' : 'completed',

            completedCount: isPausedCapped ? 0 : 1,

            totalCount: 1,

            itemsCount: unlockedMessages.length,

            streamKeys: [vid],

            resumePayload: isPausedCapped ? ckptSnapshot : null,

            reportData: visibleReport,

            isComments: false,

          });

        }

        setTimeout(() => window.TubeMetrixAuth?.maybePromptGuestUpgrade?.(), 650);

      }, 400);



    } catch (err) {

      stopChatProgressHeartbeat();

      hideProgress();

      const errMsg = String(err?.message || '');

      if (/no live chat|no_chat|disabled|not available|no chat replay|empty/i.test(errMsg)) {

        renderSmartDetectBanner(el.chatSmartFallbackBar, {

          isFallback: true,

          title: `No Live Chat Replay Found for Video [${vid}]`,

          sub: 'This looks like a regular video/VOD or chat replay is disabled. Zero free runs or credits were used — extract its Video Comments instead?',

          buttonLabel: '💬 Extract Video Comments Instead →',

          dismissLabel: 'Dismiss',

          onAction: () => {

            hideSmartDetectBanners();

            if (el.commentsUrlInput) el.commentsUrlInput.value = `https://www.youtube.com/watch?v=${vid}`;

            switchMode('comments');

            updateCommentsCostPreview();

            startCommentsDownload({ skipDupCheck: true });

          },

        });

      } else {

        alert(`Chat Extraction Error: ${errMsg}`);

      }

    } finally {

      setChatRunningFlag(false);

      el.startChatSingleBtn.disabled = false;

    }

  }



  // Option B: Channel Live Streams

  async function startChannelChatExtraction(options = {}) {

    // Require at least 1 credit to begin Channel Date Range scan

    if (window.TubeMetrixAuth) {

      const allowed = typeof window.TubeMetrixAuth.authorizeRun === 'function'

        ? await window.TubeMetrixAuth.authorizeRun(1, { mode: 'channel', credits: 1, checkOnly: true })

        : window.TubeMetrixAuth.hasCredits();

      if (!allowed) {

        if (typeof window.TubeMetrixAuth.authorizeRun !== 'function') {

          window.TubeMetrixAuth.openCreditsModal();

        }

        return;

      }

    }

    const channelUrl = el.chatChannelUrlInput.value.trim();

    if (!channelUrl) {

      alert('Please enter a YouTube Channel URL or handle (e.g. @channel or https://www.youtube.com/@channel/streams)');

      return;

    }



    let fromDate = el.chatFromDateInput.value;
    let toDate = el.chatToDateInput.value;
    if (fromDate && toDate && fromDate > toDate) {
      const tmp = fromDate;
      fromDate = toDate;
      toDate = tmp;
      el.chatFromDateInput.value = fromDate;
      el.chatToDateInput.value = toDate;
    }



    el.startChatChannelBtn.disabled = true;

    renderChatCloudBadge('chats', 'idle');

    if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';

    if (el.labelExtracted) el.labelExtracted.textContent = 'Extracted Messages';

    setProgress(10, 'Discovering Channel Live Streams...', `Querying YouTube channel ${channelUrl}...`);



    try {

      const chanHeaders = window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('extract')
        : { 'Content-Type': 'application/json' };

      const cResp = await fetch(`${API_BASE}/channel-streams`, {

        method: 'POST',

        headers: chanHeaders,

        body: JSON.stringify({

          channel_url: channelUrl,

          from_date: fromDate || null,

          to_date: toDate || null,

          max_results: null

        }),

        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined

      });



      if (!cResp.ok) throw new Error(`Failed to fetch channel streams (HTTP ${cResp.status})`);

      const cData = await cResp.json();



      if (!cData.success || !cData.streams || cData.streams.length === 0) {

        throw new Error('No live streams found for this channel matching the specified date range.');

      }



      let streams = cData.streams;
      if (fromDate || toDate) {
        streams = streams.filter(s => {
          if (!s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return false;
          if (fromDate && s.date < fromDate) return false;
          if (toDate && s.date > toDate) return false;
          return true;
        });
      }
      if (!streams.length) {
        throw new Error('No live streams found for this channel matching the specified date range.');
      }

      if (!options?.skipDupCheck) {

        const dupHandled = await checkChatOrCommentsDuplicate({

          videoIds: streams.map((s) => s.id),

          toolKind: 'chats',

          onRefetchFresh: () => startChannelChatExtraction({ skipDupCheck: true }),

        });

        if (dupHandled) {

          hideProgress();

          return;

        }

      }



      const reportTitle = `${cData.channel} (${streams.length} Streams)`;

      setProgress(20, `Found ${streams.length} Streams`, `Starting stream-by-stream chat extraction (auto-pauses cleanly at 0 CR)...`);



      const aggregatedData = await batchExtractChatMessages(streams.map(s => s.id), {

        mode: 'channel',

        paidByCredits: true,

        title: reportTitle,

        streamObjects: streams,

      });

      hideProgress();

      updateChatLiveCreditBar(false);

      if (aggregatedData.total_messages > 0 || (aggregatedData.completed_count || 0) > 0) {

        renderLiveChatReport(aggregatedData, reportTitle);

        if (aggregatedData.cloudStatus) {

          renderChatCloudBadge('chats', aggregatedData.cloudStatus, aggregatedData.cloudBackupId || '');

        }

        updateViewerSessionButton();

        maybeAutoOpenRechargeModal(currentChatCheckpoint);

      } else {

        window.TubeMetrixAuth?.openCreditsModal?.(

          'Your balance reached 0 CR before any stream could finish. Top up Credits to run.'

        );

      }



    } catch (err) {

      hideProgress();

      updateChatLiveCreditBar(false);

      alert(`Channel Audit Error: ${err.message}`);

    } finally {

      el.startChatChannelBtn.disabled = false;

    }

  }



  async function batchExtractVideoComments(vids, { perVideoLimit = 1000, perVideoCredits = 1, title = '' } = {}) {
    activeChatPauseRequested = false;
    setChatRunningFlag(true);
    const totalPlanned = vids.length;
    const runBackupId = `comm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const allComments = [];
    const completedSet = new Set();
    const completedVids = [];
    let pauseReason = '';
    let nextIdx = 0;
    let pausedByCredits = false;
    let claimLock = Promise.resolve();
    const CONCURRENCY = Math.min(3, Math.max(1, vids.length));

    updateChatLiveCreditBar(true, `Done 0/${totalPlanned} videos (${CONCURRENCY}x parallel) • Auto-stops cleanly at Pause or 0 CR`);

    function claimNextVideo() {
      const p = claimLock.then(async () => {
        if (activeChatPauseRequested) {
          pauseReason = pauseReason || 'manual';
          return null;
        }
        if (pausedByCredits || nextIdx >= vids.length) return null;
        if (window.TubeMetrixAuth?.authorizeRun) {
          const ok = await window.TubeMetrixAuth.authorizeRun(perVideoCredits, {
            mode: 'batch',
            credits: perVideoCredits,
            silent: true,
          });
          if (!ok) {
            pausedByCredits = true;
            pauseReason = 'credits_exhausted';
            return null;
          }
        }
        const vid = vids[nextIdx++];
        return { vid };
      });
      claimLock = p.catch(() => null);
      return p;
    }

    async function commentWorker() {
      while (true) {
        const work = await claimNextVideo();
        if (!work) break;
        const { vid } = work;
        try {
          const res = await fetchJsonWithRetry(`${API_BASE}/fetch-comments`, {
            url: vid,
            max_comments: perVideoLimit,
            include_replies: !el.commIncludeRepliesCheck || Boolean(el.commIncludeRepliesCheck.checked),
          });
          if (res && res.success && Array.isArray(res.comments)) {
            const vTitle = res.title || `Video [${vid}]`;
            res.comments.forEach((c) => {
              allComments.push({
                ...c,
                idx: allComments.length + 1,
                stream_id: c.stream_id || vid,
                video_title: c.video_title || vTitle,
              });
            });
          }
        } catch (e) {
          console.warn(`Batch comment error for ${vid}:`, e);
        }
        completedSet.add(vid);
        completedVids.push(vid);
        const done = completedSet.size;
        const pct = Math.min(95, Math.round((done / Math.max(1, totalPlanned)) * 100));
        setProgress(
          pct,
          `Fetching Video Comments (${done}/${totalPlanned} • ${CONCURRENCY}x)...`,
          `Extracted ${allComments.length.toLocaleString()} comments so far...`,
          allComments.length,
          new Set(allComments.map(c => c.author).filter(Boolean)).size,
          0
        );
        updateChatLiveCreditBar(true, `Completed ${done}/${totalPlanned} videos (${allComments.length.toLocaleString()} comments)`);
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => commentWorker()));

    setChatRunningFlag(false);
    const remainingVids = vids.filter((v) => !completedSet.has(v));
    const stoppedEarly = remainingVids.length > 0;
    const stats = buildCommentsStatsFromList(allComments, `batch_${totalPlanned}`, title || `Playlist Comments (${totalPlanned} Videos)`);

    if (!stoppedEarly) {
      await clearChatCheckpoint();
    } else if (pauseReason !== 'manual' && (window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0) === 0) {
      window.TubeMetrixAuth?.openCreditsModal?.(
        `Extracted ${allComments.length.toLocaleString()} comments across ${completedVids.length}/${totalPlanned} videos before reaching 0 CR. Recharge Credits to extract the rest!`,
        { neededCredits: remainingVids.length * perVideoCredits }
      );
    }

    if (allComments.length > 0 && window.TubeMetrixBackups?.isEligible?.()) {
      await syncCloudChatOrCommentsBackup({
        backupId: runBackupId,
        toolKind: 'comments',
        mode: 'batch',
        title: stats.title,
        status: stoppedEarly ? 'paused' : 'completed',
        completedCount: completedVids.length,
        totalCount: totalPlanned,
        itemsCount: allComments.length,
        streamKeys: vids,
        resumePayload: null,
        reportData: stats,
        isComments: true,
      });
    }

    return stats;
  }

  // Option C: Multi-URL Batch

  async function startMultiChatExtraction(options = {}) {

    if (state.multiUrlQueue.length === 0) {

      alert('Please add at least 1 stream to the batch list.');

      return;

    }

    const { target, perVideoLimit, perVideoCredits } = getBatchTargetConfig();

    if (!options?.skipDupCheck) {

      const dupHandled = await checkChatOrCommentsDuplicate({

        videoIds: state.multiUrlQueue,

        toolKind: target === 'comments' ? 'comments' : 'chats',

        onRefetchFresh: () => startMultiChatExtraction({ skipDupCheck: true }),

      });

      if (dupHandled) return;

    }

    // Require at least minimum credits to start the first item; claims seamlessly item-by-item

    if (window.TubeMetrixAuth) {

      if (typeof window.TubeMetrixAuth.authorizeRun === 'function') {

        if (!(await window.TubeMetrixAuth.authorizeRun(perVideoCredits, { mode: 'batch', credits: perVideoCredits, checkOnly: true }))) return;

      } else if (typeof window.TubeMetrixAuth.checkQuota === 'function') {

        if (!window.TubeMetrixAuth.checkQuota(1, { mode: 'batch' })) return;

      }

    }

    const queue = [...state.multiUrlQueue];

    if (target === 'comments') {
      const reportTitle = `Playlist / Batch Comments (${queue.length} Videos)`;
      el.startChatMultiBtn.disabled = true;
      renderChatCloudBadge('comments', 'idle');
      if (el.resultsCommentsSection) el.resultsCommentsSection.style.display = 'none';
      if (el.labelExtracted) el.labelExtracted.textContent = 'Comments Downloaded';
      setProgress(12, `Starting Batch Comments (${queue.length} Videos)...`, 'Extracting comments across playlist/batch URLs...');
      try {
        const commReport = await batchExtractVideoComments(queue, { perVideoLimit, perVideoCredits, title: reportTitle });
        hideProgress();
        updateChatLiveCreditBar(false);
        if (commReport.total_comments > 0) {
          state.lastExtractionType = 'comments';
          renderCommentsReport(commReport);
        } else {
          alert('No comments were found across the queued public videos.');
        }
      } catch (err) {
        hideProgress();
        updateChatLiveCreditBar(false);
        alert(`Batch Comments Error: ${err.message}`);
      } finally {
        el.startChatMultiBtn.disabled = false;
      }
      return;
    }

    const reportTitle = `Custom URL Batch (${queue.length} Streams)`;

    el.startChatMultiBtn.disabled = true;

    renderChatCloudBadge('chats', 'idle');

    if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';

    if (el.labelExtracted) el.labelExtracted.textContent = 'Extracted Messages';



    try {

      const aggregatedData = await batchExtractChatMessages(queue, {

        mode: 'batch',

        paidByCredits: true,

        title: reportTitle,

      });

      hideProgress();

      updateChatLiveCreditBar(false);

      if (aggregatedData.total_messages > 0 || (aggregatedData.completed_count || 0) > 0) {

        renderLiveChatReport(aggregatedData, reportTitle);

        if (aggregatedData.cloudStatus) {

          renderChatCloudBadge('chats', aggregatedData.cloudStatus, aggregatedData.cloudBackupId || '');

        }

        updateViewerSessionButton();

        maybeAutoOpenRechargeModal(currentChatCheckpoint);

      } else {

        window.TubeMetrixAuth?.openCreditsModal?.(

          'Insufficient Credits to process the first queued stream. Buy Credits to run.'

        );

      }

    } catch (err) {

      hideProgress();

      updateChatLiveCreditBar(false);

      alert(`Batch Extraction Error: ${err.message}`);

    } finally {

      el.startChatMultiBtn.disabled = false;

    }

  }



  // Helper: Batch Stream Chat Processor (Stream-by-Stream Metering + Safe Auto-Pause)

  async function batchExtractChatMessages(vids, options = {}) {

    const mode = options?.mode || 'batch';

    const paidByCredits = Boolean(options?.paidByCredits);

    const title = options?.title || `Batch (${vids.length} Streams)`;

    const initialMessages = Array.isArray(options?.initialMessages) ? options.initialMessages : [];

    const completedVids = Array.isArray(options?.completedBefore) ? [...options.completedBefore] : [];

    const totalPlanned = Math.max(vids.length + completedVids.length, Number(options?.totalPlannedStreams || vids.length));

    const runBackupId = options?.cloudBackupId || `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const allPlannedStreamKeys = [...new Set([...completedVids, ...vids].filter(Boolean))];



    activeChatPauseRequested = false;

    setChatRunningFlag(true);

    let allMessages = [...initialMessages];

    let lockedTail = [];

    let continuationToken = '';

    let hasMoreOnServer = false;

    let lockedStreamId = '';

    let lockedStreamTotal = 0;

    let unlockedOnStream = 0;

    let remainingVids = [];

    let pauseReason = '';



    const preBal = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;

    const initMeterNote = paidByCredits && preBal < vids.length

      ? `Partial balance (${preBal} CR for ${vids.length} streams) — auto-stops cleanly at 0 CR`

      : `Done ${completedVids.length}/${totalPlanned} • Auto-stops at 0 CR`;

    updateChatLiveCreditBar(true, initMeterNote);

    chatStreamMetrics.total = totalPlanned;
    chatStreamMetrics.processed = completedVids.length;
    chatStreamMetrics.failed = 0;
    chatStreamMetrics.noChat = 0;
    chatStreamMetrics.membersOnly = 0;
    if (el.chatStreamMetricsGrid) el.chatStreamMetricsGrid.style.display = 'grid';
    updateChatStreamMetricsUI();

    const streamObjs = options?.streamObjects || vids.map((v, idx) => ({ id: v, url: `https://www.youtube.com/watch?v=${v}`, title: `Live Stream [${v}]` }));
    initChatStreamAuditSystem(streamObjs, totalPlanned);



    const CHATS_BATCH_CONCURRENCY = Math.min(3, Math.max(1, vids.length));
    let nextQueueIdx = 0;
    let pausedByCredits = false;
    let claimLock = Promise.resolve();
    const completedSet = new Set(completedVids);

    function claimNextBatchStream() {
      const p = claimLock.then(async () => {
        if (activeChatPauseRequested) {
          pauseReason = pauseReason || 'manual';
          return null;
        }
        if (pausedByCredits || nextQueueIdx >= vids.length) {
          return null;
        }
        if (paidByCredits && window.TubeMetrixAuth?.authorizeRun) {
          const streamOk = await window.TubeMetrixAuth.authorizeRun(1, {
            mode,
            credits: 1,
            silent: true,
          });
          updateChatLiveCreditBar(true, `Processing ${Math.min(completedSet.size + CHATS_BATCH_CONCURRENCY, totalPlanned)} of ${totalPlanned} (${CHATS_BATCH_CONCURRENCY}x parallel)`);
          if (!streamOk) {
            pausedByCredits = true;
            pauseReason = 'credits_exhausted';
            return null;
          }
        }
        const idx = nextQueueIdx++;
        return { idx, vid: vids[idx] };
      });
      claimLock = p.catch(() => null);
      return p;
    }

    const startPct = Math.min(95, Math.round((completedSet.size / totalPlanned) * 100));
    startChatProgressHeartbeat(startPct, 97, [
      `Extracting up to ${CHATS_BATCH_CONCURRENCY} streams in parallel...`,
      `Parsing contributors, timestamps & donation events...`
    ]);

    const saveIncrementalCheckpoint = () => {
      const remAfterStream = vids.filter((v) => !completedSet.has(v));
      if (remAfterStream.length > 0 && (paidByCredits || window.TubeMetrixBackups?.isEligible?.())) {
        const incCkpt = {
          kind: mode === 'channel' ? 'channel' : 'batch',
          mode,
          cloudBackupId: runBackupId,
          title,
          streamId: `batch_${totalPlanned}`,
          unlockedMessages: [...allMessages],
          lockedTail: [],
          continuationToken: '',
          hasMoreOnServer: false,
          lockedStreamTotal: null,
          unlockedOnStream: 0,
          remainingVids: remAfterStream,
          completedVids: [...completedVids],
          totalPlannedStreams: totalPlanned,
          pauseReason: 'interrupted',
        };
        if (paidByCredits && window.TubeMetrixAuth?.checkpoints) {
          window.TubeMetrixAuth.checkpoints.save(CHAT_PAUSE_CKPT_KEY, incCkpt, { allowGuest: false });
        }
        if (window.TubeMetrixBackups?.isEligible?.()) {
          window.TubeMetrixBackups.queueBackupSave({
            id: runBackupId,
            toolKind: 'chats',
            mode,
            title,
            status: 'in_progress',
            completedCount: completedVids.length,
            totalCount: totalPlanned,
            itemsCount: allMessages.length,
            streamKeys: allPlannedStreamKeys,
            resumePayload: incCkpt,
          });
        }
      }
    };

    async function runChatWorker() {
      while (true) {
        const work = await claimNextBatchStream();
        if (!work) break;
        const { vid } = work;
        const streamCap = paidByCredits ? 3000 : 1000; // 1 Credit = Up to 3,000 Live Chats per stream

        try {
          const res = await fetchJsonWithRetry(`${API_BASE}/fetch-chat`, {
            url: vid,
            max_messages: streamCap,
          });

          if (res.success && res.data && res.data.messages) {
            const workerStreamTitle = res.data?.title || res.title || '';
            const rawMsgs = res.data.messages.map((m) => ({
              ...m,
              stream_id: m.stream_id || vid,
              stream_title: m.stream_title || workerStreamTitle,
            }));

            const allowedForStream = Math.min(rawMsgs.length, streamCap);
            const unlockedSlice = rawMsgs.slice(0, allowedForStream);
            unlockedSlice.forEach((m) => allMessages.push(m));
            completedSet.add(vid);
            completedVids.push(vid);
            chatStreamMetrics.processed++;
            updateChatStreamMetricsUI();

            const hasStreamOverflow = Boolean(rawMsgs.length > allowedForStream || (res.has_more && res.continuation_token));
            recordChatStreamAuditItem({
              vid,
              url: `https://www.youtube.com/watch?v=${vid}`,
              title: res.data?.title || res.title || `Live Stream [${vid}]`,
              date: res.data?.upload_date || res.upload_date || '',
              status: 'processed',
              info: hasStreamOverflow
                ? `${allowedForStream.toLocaleString()} messages extracted (1 Cr batch unit)`
                : `${rawMsgs.length.toLocaleString()} messages extracted`
            });
          } else if (res.error === "MEMBERS_ONLY" || res.is_members_only || res.error === "PRIVATE_STREAM" || res.is_private) {
            chatStreamMetrics.membersOnly++;
            completedSet.add(vid);
            completedVids.push(vid);
            updateChatStreamMetricsUI();

            const isPvt = res.error === "PRIVATE_STREAM" || res.is_private;
            recordChatStreamAuditItem({
              vid,
              url: `https://www.youtube.com/watch?v=${vid}`,
              title: res.title || `Live Stream [${vid}]`,
              status: isPvt ? 'private' : 'members_only',
              reason: res.message || (isPvt ? 'Private restricted stream' : 'Channel membership required (level locked)')
            });
          } else if (res.error === "NO_CHAT_AVAILABLE") {
            chatStreamMetrics.noChat++;
            completedSet.add(vid);
            completedVids.push(vid);
            updateChatStreamMetricsUI();

            recordChatStreamAuditItem({
              vid,
              url: `https://www.youtube.com/watch?v=${vid}`,
              title: res.title || `Live Stream [${vid}]`,
              status: 'no_chat',
              reason: 'Live chat replay was disabled by streamer'
            });
          } else {
            chatStreamMetrics.failed++;
            completedSet.add(vid);
            completedVids.push(vid);
            updateChatStreamMetricsUI();

            recordChatStreamAuditItem({
              vid,
              url: `https://www.youtube.com/watch?v=${vid}`,
              title: res.title || `Live Stream [${vid}]`,
              status: 'failed',
              reason: res.message || 'Stream unavailable or restricted'
            });
          }
        } catch (e) {
          console.warn(`Failed to process stream ${vid}:`, e);
          chatStreamMetrics.failed++;
          completedSet.add(vid);
          completedVids.push(vid);
          updateChatStreamMetricsUI();

          recordChatStreamAuditItem({
            vid,
            url: `https://www.youtube.com/watch?v=${vid}`,
            title: `Live Stream [${vid}]`,
            status: 'failed',
            reason: e?.message ? `Network error: ${e.message}` : 'Network timeout / server busy'
          });
        }

        const doneNow = completedSet.size;
        const pctNow = Math.min(99, Math.round((doneNow / totalPlanned) * 100));
        const previewStats = aggregateMessagesIntoStats(allMessages, `batch_${totalPlanned}`);
        setProgress(
          pctNow,
          `Processed ${doneNow} of ${totalPlanned} Streams (${pctNow}%)`,
          `Completed ${vid} • Running up to ${CHATS_BATCH_CONCURRENCY} streams concurrently...`,
          previewStats.total_messages,
          previewStats.unique_chatters,
          previewStats.events_count
        );
        saveIncrementalCheckpoint();
      }
    }

    await Promise.all(Array.from({ length: CHATS_BATCH_CONCURRENCY }, () => runChatWorker()));
    stopChatProgressHeartbeat();
    remainingVids = vids.filter((v) => !completedSet.has(v));



    const stoppedEarly = Boolean(remainingVids.length > 0);

    const ckptPayload = {

      kind: mode === 'channel' ? 'channel' : 'batch',

      mode,

      cloudBackupId: runBackupId,

      title,

      streamId: lockedStreamId || `batch_${totalPlanned}`,

      unlockedMessages: allMessages,

      lockedTail,

      continuationToken,

      hasMoreOnServer,

      lockedStreamTotal: lockedStreamTotal || null,

      unlockedOnStream,

      remainingVids,

      completedVids,

      totalPlannedStreams: totalPlanned,

      pauseReason: pauseReason || 'credits_exhausted',

    };



    if (stoppedEarly) {

      await saveChatCheckpoint(ckptPayload, { allowGuest: false });

      if (el.statusTitle) el.statusTitle.textContent = `⏸ Paused: ${completedVids.length} of ${totalPlanned} Streams Checked`;
      if (el.statusTicker) el.statusTicker.textContent = `${totalPlanned - completedVids.length} stream(s) saved safely. Review audit breakdown below.`;

    } else {

      await clearChatCheckpoint();

      if (el.statusTitle) el.statusTitle.textContent = `✅ All Streams Completed (100%)`;
      if (el.statusTicker) el.statusTicker.textContent = `Processed ${completedVids.length} streams. Review audit breakdown and live chat report below.`;
      if (el.progressBarFill) el.progressBarFill.style.width = '100%';
      if (el.progressPercent) el.progressPercent.textContent = '100%';

    }



    const finalStats = aggregateMessagesIntoStats(allMessages, `batch_${totalPlanned}`);

    finalStats.completed_count = completedVids.length;

    finalStats.title = title;

    setChatRunningFlag(false);



    if (window.TubeMetrixBackups?.isEligible?.() && (stoppedEarly ? completedVids.length > 0 : allMessages.length > 0)) {

      finalStats.cloudStatus = 'saving';

      finalStats.cloudBackupId = runBackupId;

      syncCloudChatOrCommentsBackup({

        backupId: runBackupId,

        toolKind: 'chats',

        mode,

        title,

        status: stoppedEarly ? 'paused' : 'completed',

        completedCount: completedVids.length,

        totalCount: totalPlanned,

        itemsCount: allMessages.length,

        streamKeys: allPlannedStreamKeys,

        resumePayload: stoppedEarly ? ckptPayload : null,

        reportData: finalStats,

        isComments: false,

      }).catch(() => {});

    }



    return finalStats;

  }



  // Option D: Video, Shorts & Community Post Comments Downloader

  async function startCommentsDownload(options = {}) {

    const raw = el.commentsUrlInput.value.trim();

    const target = extractCommentTargetId(raw);

    if (target.kind === 'channel_posts_tab') {

      alert('Please paste a direct Community Post URL (e.g. youtube.com/post/Ugkx... or ?lb=Ugkx...). Click the post timestamp on YouTube to copy its link.');

      return;

    }

    const vid = target.id;
    const isCommunityPost = target.kind === 'community_post';

    if (!vid) {

      alert('Please enter a valid YouTube Video, Shorts, or Community Post URL / ID.');

      return;

    }



    if (!options?.skipDupCheck) {

      const dupHandled = await checkChatOrCommentsDuplicate({

        videoIds: [vid],

        toolKind: 'comments',

        onRefetchFresh: () => startCommentsDownload({ skipDupCheck: true }),

      });

      if (dupHandled) return;

    }



    const limit = parseInt(el.commentsLimitSelect.value, 10) || 1000;

    const isFreeEligibleTier = limit <= FREE_COMMENTS_LIMIT;

    const neededCredits = Math.max(1, Math.ceil(limit / 1000));

    let usingFreeComments = false;

    let affordableLimit = limit;

    if (window.TubeMetrixAuth) {

      if (window.TubeMetrixAuth.whenReady) await window.TubeMetrixAuth.whenReady();

      if (!isFreeEligibleTier) {

        if (!window.TubeMetrixAuth.isLoggedIn?.()) {

          window.TubeMetrixAuth.openAuthModal?.(

            `Downloading up to ${limit.toLocaleString()} video comments requires Google Sign-In and ${neededCredits} Prepaid Credits (1 Credit = 1,000 Comments).`

          );

          return;

        }

        const ok = await window.TubeMetrixAuth.authorizeRun?.(1, { mode: 'comments', credits: 1, forceCredits: true, checkOnly: true });

        if (!ok) return;

        const userBal = Number(window.TubeMetrixAuth?.getCreditsBalance?.() ?? neededCredits);

        if (!Number.isFinite(userBal) || userBal < 1) {

          await window.TubeMetrixAuth.authorizeRun?.(neededCredits, { mode: 'comments', credits: neededCredits, forceCredits: true, checkOnly: true });

          return;

        }

        affordableLimit = Math.min(limit, userBal * 1000);

      } else if (typeof window.TubeMetrixAuth.authorizeRun === 'function') {

        if (!(await window.TubeMetrixAuth.authorizeRun(1, { mode: 'comments_free', credits: neededCredits, checkOnly: true }))) return;

        const cAuthReason = window.TubeMetrixAuth?.getLastRunAuth?.()?.reason;

        if (cAuthReason === 'free') {

          usingFreeComments = true;

          const freeCommLeft = window.TubeMetrixAuth?.getFreeCommentsRemaining?.() ?? limit;

          affordableLimit = Math.min(limit, Math.max(1, freeCommLeft));

        }

      } else if (typeof window.TubeMetrixAuth.checkQuota === 'function') {

        if (!window.TubeMetrixAuth.checkQuota(1, { mode: 'single' })) return;

      }

    }



    const runBackupId = `comm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;



    hideSmartDetectBanners();

    el.startCommentsBtn.disabled = true;

    setChatRunningFlag(true);

    activeChatPauseRequested = false;

    renderChatCloudBadge('comments', 'idle');

    if (affordableLimit > 10000) {
      updateChatLiveCreditBar(true, `Downloading up to ${affordableLimit.toLocaleString()} comments • Click Pause & Save to stop anytime`);
    } else {
      updateChatLiveCreditBar(false);
    }

    if (el.resultsCommentsSection) el.resultsCommentsSection.style.display = 'none';

    if (el.labelExtracted) el.labelExtracted.textContent = 'Comments Downloaded';

    setProgress(20, `Fetching ${isCommunityPost ? 'Community Post' : 'Video'} Comments [${vid}]...`, 'Connecting to YouTube comments extraction engine...');



    try {

      setProgress(25, `Streaming Comments (Target: ${affordableLimit.toLocaleString()})...`, 'Extracting comments, author handles, likes & replies...');

      startChatProgressHeartbeat(25, 88, [

        `Fetching up to ${affordableLimit.toLocaleString()} comments from YouTube (${vid})...`,

        'Collecting top comments, replies & pinned threads...',

        'Settling only actual comments returned (zero overcharge)...'

      ]);



      let videoTitle = `${isCommunityPost ? 'Community Post' : 'Video'} [${vid}]`;

      let unlockedComments = [];

      let lockedTail = [];

      let continuationToken = '';

      let hasMoreOnServer = false;

      let lastResObj = null;

      let resElapsed = 1.5;



      const includeRepliesOpt = !el.commIncludeRepliesCheck || Boolean(el.commIncludeRepliesCheck.checked);

      if (limit <= 10000) {

        const res = await fetchJsonWithRetry(`${API_BASE}/fetch-comments`, {

          url: vid,

          max_comments: affordableLimit,

          include_replies: includeRepliesOpt,

        }, 1, { authMode: usingFreeComments ? 'comments_free' : 'comments' });

        stopChatProgressHeartbeat();



        if (!res.success) {

          throw new Error(res.error || 'Failed to download comments.');

        }



        videoTitle = res.title || videoTitle;

        const fetchedComments = (res.comments || []).map((c, idx) => ({

          ...c,

          idx: idx + 1,

          stream_id: c.stream_id || vid,

          video_title: c.video_title || videoTitle,

        }));

        let allowedCount = Math.min(fetchedComments.length, affordableLimit);

        if (allowedCount > 0 && window.TubeMetrixAuth && typeof window.TubeMetrixAuth.authorizeRun === 'function') {

          if (usingFreeComments) {

            const okFree = await window.TubeMetrixAuth.authorizeRun(allowedCount, {
              mode: 'comments_free',
              count: allowedCount,
              silent: true,
            });

            if (!okFree) {
              throw new Error('Quota verification failed before unlocking comments.');
            }

          } else {

            const actualCreditsUsed = Math.max(1, Math.ceil(allowedCount / 1000));
            const commAuthMode = isFreeEligibleTier ? 'comments_free' : 'comments';

            const okDeduct = await window.TubeMetrixAuth.authorizeRun(actualCreditsUsed, {
              mode: commAuthMode,
              credits: actualCreditsUsed,
              forceCredits: true,
              silent: true,
            });

            if (!okDeduct) {
              throw new Error('Credit verification failed before unlocking comments.');
            }

          }

        }

        lastResObj = res;

        resElapsed = res.elapsed_sec || 1.5;

        unlockedComments = fetchedComments.slice(0, allowedCount);

        lockedTail = fetchedComments.slice(allowedCount);

        hasMoreOnServer = Boolean(

          lockedTail.length === 0 &&

            res.has_more &&

            res.continuation_token &&

            unlockedComments.length < limit

        );

        continuationToken = hasMoreOnServer ? res.continuation_token : '';

      } else {

        // Chunked 10k-item comment download so giant pulls save partial progress online cleanly

        let chunkIdx = 0;

        let nextToken = '';

        let keepFetching = true;

        let userManuallyPausedComments = false;

        let remainingPaidAllowance = 0;

        resElapsed = 0;



        while (keepFetching && unlockedComments.length < affordableLimit) {

          if (activeChatPauseRequested) {
            userManuallyPausedComments = true;
            hasMoreOnServer = Boolean(nextToken);
            continuationToken = nextToken;
            break;
          }

          const chunkLimit = Math.min(10000, affordableLimit - unlockedComments.length);

          const payload = { url: vid, max_comments: chunkLimit, include_replies: includeRepliesOpt };

          if (chunkIdx > 0 && nextToken) {

            payload.continuation_token = nextToken;

          }

          if (chunkIdx > 0 && window.TubeMetrixAuth && !window.TubeMetrixAuth.getRenderToken?.()) {
            await window.TubeMetrixAuth.authorizeRun?.(1, {
              mode: usingFreeComments ? 'comments_free' : 'comments',
              credits: 1,
              checkOnly: true,
              silent: true,
            });
          }

          const res = await fetchJsonWithRetry(`${API_BASE}/fetch-comments`, payload, 1, {
            authMode: usingFreeComments ? 'comments_free' : 'comments',
          });

          if (!res.success) {

            if (chunkIdx === 0) {

              throw new Error(res.error || 'Failed to download comments.');

            }

            break;

          }

          if (res.title) videoTitle = res.title;

          resElapsed += (res.elapsed_sec || 0);



          const chunkItems = (res.comments || []).map((c) => ({

            ...c,

            stream_id: c.stream_id || vid,

            video_title: c.video_title || videoTitle,

          }));

          if (!chunkItems.length) {

            hasMoreOnServer = false;

            continuationToken = '';

            break;

          }



          let allowedInChunk = Math.min(chunkItems.length, Math.max(0, affordableLimit - unlockedComments.length));

          if (allowedInChunk > remainingPaidAllowance && window.TubeMetrixAuth && typeof window.TubeMetrixAuth.authorizeRun === 'function') {

            const overageItems = allowedInChunk - remainingPaidAllowance;

            const chunkNeedCr = Math.ceil(overageItems / 1000);

            let usedChunkCr = 0;

            const okChunk = await window.TubeMetrixAuth.authorizeRun(chunkNeedCr, {
              mode: 'comments',
              credits: chunkNeedCr,
              forceCredits: true,
              silent: true,
            });

            if (okChunk) {

              usedChunkCr = chunkNeedCr;

            } else {

              const balNow = Math.max(0, Math.floor(Number(window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0)));

              if (balNow > 0 && balNow < chunkNeedCr) {

                const okPartial = await window.TubeMetrixAuth.authorizeRun(balNow, {
                  mode: 'comments',
                  credits: balNow,
                  forceCredits: true,
                  silent: true,
                });

                if (okPartial) usedChunkCr = balNow;

              }

            }

            remainingPaidAllowance += usedChunkCr * 1000;

            allowedInChunk = Math.min(allowedInChunk, remainingPaidAllowance);

          }

          remainingPaidAllowance = Math.max(0, remainingPaidAllowance - allowedInChunk);



          const baseOffset = unlockedComments.length;

          const chunkUnlocked = chunkItems.slice(0, allowedInChunk).map((c, idx) => ({

            ...c,

            idx: baseOffset + idx + 1,

          }));

          unlockedComments.push(...chunkUnlocked);

          lockedTail = chunkItems.slice(allowedInChunk);

          nextToken = res.continuation_token || '';

          continuationToken = lockedTail.length === 0 && res.has_more && nextToken && unlockedComments.length < limit

            ? nextToken

            : '';

          hasMoreOnServer = Boolean(continuationToken);

          keepFetching = !activeChatPauseRequested && hasMoreOnServer && lockedTail.length === 0;

          if (activeChatPauseRequested && hasMoreOnServer) {
            userManuallyPausedComments = true;
          }

          chunkIdx++;



          if (keepFetching && unlockedComments.length < affordableLimit && window.TubeMetrixBackups?.isEligible?.()) {

            const incCkpt = {

              kind: 'comments_overflow',

              mode: 'comments',

              cloudBackupId: runBackupId,

              title: videoTitle,

              streamId: vid,

              unlockedMessages: [...unlockedComments],

              lockedTail: [],

              continuationToken,

              hasMoreOnServer: true,

              requestedLimit: limit,

              unlockedOnStream: unlockedComments.length,

              remainingVids: [],

              completedVids: [vid],

              totalPlannedStreams: 1,

              pauseReason: 'interrupted',

            };

            window.TubeMetrixAuth?.checkpoints?.save(CHAT_PAUSE_CKPT_KEY, incCkpt, { allowGuest: false });

            syncCloudChatOrCommentsBackup({

              backupId: runBackupId,

              toolKind: 'comments',

              mode: 'comments',

              title: videoTitle,

              status: 'in_progress',

              completedCount: 0,

              totalCount: 1,

              itemsCount: unlockedComments.length,

              streamKeys: [vid],

              resumePayload: incCkpt,

              isComments: true,

            });

          }

        }

        stopChatProgressHeartbeat();

      }



      const totalFetchedKnown = unlockedComments.length + lockedTail.length;

      const isPausedCapped = lockedTail.length > 0 || hasMoreOnServer;

      const ckptSnapshot = {

        kind: 'comments_overflow',

        mode: 'comments',

        cloudBackupId: runBackupId,

        title: videoTitle,

        streamId: vid,

        unlockedMessages: unlockedComments,

        lockedTail,

        continuationToken: hasMoreOnServer ? continuationToken : '',

        hasMoreOnServer,

        requestedLimit: limit,

        lockedStreamTotal: lockedTail.length > 0 ? totalFetchedKnown : null,

        unlockedOnStream: unlockedComments.length,

        remainingVids: [],

        completedVids: [vid],

        totalPlannedStreams: 1,

        pauseReason: (typeof userManuallyPausedComments !== 'undefined' && userManuallyPausedComments)
          ? 'manual'
          : (usingFreeComments ? 'free_limit' : 'credits_exhausted'),

      };



      if (isPausedCapped) {

        await saveChatCheckpoint(ckptSnapshot, { allowGuest: false });

      } else {

        await clearChatCheckpoint();

      }



      const finalReport = (lockedTail.length > 0 || !lastResObj)

        ? buildCommentsStatsFromList(unlockedComments, vid, videoTitle)

        : {

            ...lastResObj,

            comments: unlockedComments,

            total_comments: unlockedComments.length,

          };



      state.commentsData = finalReport;

      state.lastExtractionType = 'comments';



      setProgress(

        100,

        isPausedCapped ? 'Partial Limit Reached!' : 'Complete!',

        `Downloaded ${finalReport.total_comments} comments in ${resElapsed || 1.5}s`,

        finalReport.total_comments,

        finalReport.unique_commenters,

        0

      );



      setTimeout(async () => {

        hideProgress();

        renderCommentsReport(finalReport);

        renderChatLimitAndResumeBanners();

        window.refreshSingleQuotaBars?.();

        const balAfterComm = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;

        const freeCommAfter = window.TubeMetrixAuth?.getFreeCommentsRemaining?.() ?? 0;

        if (isPausedCapped && balAfterComm === 0 && freeCommAfter === 0 && ckptSnapshot.pauseReason !== 'manual') {

          maybeAutoOpenRechargeModal(currentChatCheckpoint);

        }

        if (finalReport.total_comments > 0 && window.TubeMetrixBackups?.isEligible?.()) {

          await syncCloudChatOrCommentsBackup({

            backupId: runBackupId,

            toolKind: 'comments',

            mode: 'comments',

            title: videoTitle,

            status: isPausedCapped ? 'paused' : 'completed',

            completedCount: isPausedCapped ? 0 : 1,

            totalCount: 1,

            itemsCount: unlockedComments.length,

            streamKeys: [vid],

            resumePayload: isPausedCapped ? ckptSnapshot : null,

            reportData: finalReport,

            isComments: true,

          });

        }

        if (isFreeEligibleTier) {

          setTimeout(() => window.TubeMetrixAuth?.maybePromptGuestUpgrade?.(), 650);

        }

      }, 400);



    } catch (err) {

      stopChatProgressHeartbeat();

      hideProgress();

      alert(`Comments Error: ${err.message}`);

    } finally {

      setChatRunningFlag(false);

      el.startCommentsBtn.disabled = false;

    }

  }



  // ─────────────────────────────────────────────

  // 5. INTERACTIVE VIEW RESULTS MODAL CONTROLLER

  // ─────────────────────────────────────────────

  function initChatViewer() {

    initInspectionModal();

  }



  function initInspectionModal() {

    // Open Local .json File button inside modal

    if (el.vmLoadLocalFileBtn && el.vmFileInput) {

      el.vmLoadLocalFileBtn.addEventListener('click', () => el.vmFileInput.click());

      el.vmFileInput.addEventListener('change', (e) => {

        if (e.target.files && e.target.files.length > 0) {

          handleUploadedFileForViewer(e.target.files[0]);

        }

      });

    }



    // Quick Event filter pills inside Modal

    if (el.vmQuickBar) {

      el.vmQuickBar.querySelectorAll('.vm-pill').forEach(pill => {

        pill.addEventListener('click', () => {

          el.vmQuickBar.querySelectorAll('.vm-pill').forEach(p => p.classList.remove('active'));

          pill.classList.add('active');

          state.viewer.filters.event = pill.dataset.eventFilter;

          applyViewerFilters();

        });

      });

    }



    // Stream ID Filter Dropdown (Crucial for bulk streams!)

    if (el.vmFilterStream) {

      el.vmFilterStream.addEventListener('change', (e) => {

        state.viewer.filters.streamId = e.target.value;

        applyViewerFilters();

      });

    }



    // User Role Filter

    if (el.vmFilterRole) {

      el.vmFilterRole.addEventListener('change', (e) => {

        state.viewer.filters.role = e.target.value;

        applyViewerFilters();

      });

    }



    // Min Superchat Amount Filter

    if (el.vmFilterMinAmount) {

      el.vmFilterMinAmount.addEventListener('change', (e) => {

        state.viewer.filters.minAmount = parseFloat(e.target.value) || 0;

        applyViewerFilters();

      });

    }



    // Sort Dropdown

    if (el.vmFilterSort) {

      el.vmFilterSort.addEventListener('change', (e) => {

        state.viewer.filters.sort = e.target.value;

        applyViewerFilters();

      });

    }



    // Live Search Input

    if (el.vmSearchInput) {

      el.vmSearchInput.addEventListener('input', (e) => {

        const val = e.target.value;

        state.viewer.filters.searchQuery = val.toLowerCase().trim();

        if (el.vmSearchClearBtn) {

          el.vmSearchClearBtn.style.display = val.length > 0 ? 'flex' : 'none';

        }

        applyViewerFilters();

      });

    }



    if (el.vmSearchClearBtn) {

      el.vmSearchClearBtn.addEventListener('click', () => {

        if (el.vmSearchInput) {

          el.vmSearchInput.value = '';

          el.vmSearchInput.focus();

        }

        el.vmSearchClearBtn.style.display = 'none';

        state.viewer.filters.searchQuery = '';

        applyViewerFilters();

      });

    }



    // Reset Filters Button

    if (el.vmResetFiltersBtn) {

      el.vmResetFiltersBtn.addEventListener('click', resetViewerFilters);

    }



    // Table vs Feed Toggle

    if (el.vmToggleTableBtn && el.vmToggleFeedBtn) {

      el.vmToggleTableBtn.addEventListener('click', () => {

        state.viewer.style = 'table';

        el.vmToggleTableBtn.classList.add('active');

        el.vmToggleFeedBtn.classList.remove('active');

        if (el.vmTableContainer) el.vmTableContainer.style.display = 'block';

        if (el.vmFeedContainer) el.vmFeedContainer.style.display = 'none';

      });



      el.vmToggleFeedBtn.addEventListener('click', () => {

        state.viewer.style = 'feed';

        el.vmToggleFeedBtn.classList.add('active');

        el.vmToggleTableBtn.classList.remove('active');

        if (el.vmTableContainer) el.vmTableContainer.style.display = 'none';

        if (el.vmFeedContainer) el.vmFeedContainer.style.display = 'block';

      });

    }



    // Modal Export Suite

    if (el.vmExportExcelBtn) el.vmExportExcelBtn.addEventListener('click', exportViewerFilteredExcel);

    if (el.vmExportTxtBtn) el.vmExportTxtBtn.addEventListener('click', exportViewerFilteredTxt);

    if (el.vmExportCsvBtn) el.vmExportCsvBtn.addEventListener('click', exportViewerFilteredCsv);

    if (el.vmCopyVisibleBtn) el.vmCopyVisibleBtn.addEventListener('click', copyVisibleRowsToClipboard);

  }



  function openViewResultsModal(type = 'chats') {

    state.viewer.sourceType = type;



    if (type === 'chats') {

      if (!state.liveChatData || !state.liveChatData.messages || state.liveChatData.messages.length === 0) {

        alert('No live chats currently available to view. Please fetch or extract a stream first.');

        return;

      }

      loadDataIntoViewer(state.liveChatData, state.liveChatData.title || `Live Stream [${state.liveChatData.stream_id || 'Batch'}]`, '🔴 Live Stream Replay');

    } else if (type === 'comments') {

      if (!state.commentsData || !state.commentsData.comments || state.commentsData.comments.length === 0) {

        alert('No comments currently available to view. Please download comments from a video first.');

        return;

      }

      const selected = getSelectedCommentsForExport();
      const adapted = adaptCommentsForViewer({ ...state.commentsData, comments: selected.length ? selected : state.commentsData.comments });

      loadDataIntoViewer(adapted, state.commentsData.video_title || `Video [${state.commentsData.video_id}]`, '💬 Video Comments');

    }



    if (el.viewResultsModal) {

      el.viewResultsModal.style.display = 'flex';

      document.body.style.overflow = 'hidden';

    }

  }



  function closeViewResultsModal() {

    if (el.viewResultsModal) {

      el.viewResultsModal.style.display = 'none';

      document.body.style.overflow = '';

    }

  }



  function adaptCommentsForViewer(commData) {
    const rawComments = commData.comments || [];
    const parentAuthorMap = new Map();
    rawComments.forEach((c) => {
      if (c.id && !c.parent_comment_id) {
        parentAuthorMap.set(c.id, c.author || 'Anonymous');
      }
    });

    const msgs = rawComments.map((c, idx) => {
      const isRep = Boolean(c.parent_comment_id || c.is_reply);
      const pAuthor = c.parent_comment_id ? parentAuthorMap.get(c.parent_comment_id) : '';
      const prefix = isRep ? `[↳ Reply${pAuthor ? ` to ${pAuthor}` : ''}] ` : '';
      return {
        idx: idx + 1,
        stream_id: c.stream_id || commData.video_id || '',
        time: c.published_time || 'Uploaded',
        author: c.author || 'Anonymous',
        event_type: isRep ? 'REPLY' : 'COMMENT',
        message: `${prefix}${c.text || ''}`,
        badges: c.badges || [],
        likes: c.likes || 0,
        reply_count: c.reply_count || 0,
        parent_comment_id: c.parent_comment_id || '',
        is_reply: isRep,
        details: isRep ? `Reply${pAuthor ? ` to ${pAuthor}` : ''}` : (c.likes ? `${c.likes} Likes` : ''),
      };
    });

    return {
      stream_id: commData.video_id || 'comments',
      title: commData.video_title || commData.title || 'Video Comments Feed',
      total_messages: msgs.length,
      messages: msgs
    };
  }



  function handleUploadedFileForViewer(file) {

    if (!file.name.endsWith('.json')) {

      alert('Please select a valid .json or .live_chat.json file.');

      return;

    }



    const reader = new FileReader();

    reader.onload = function (e) {

      try {

        const text = e.target.result;

        let parsed = null;



        try {

          const directJson = JSON.parse(text);

          if (directJson.messages && Array.isArray(directJson.messages)) {

            parsed = directJson;

          } else if (Array.isArray(directJson)) {

            parsed = {

              stream_id: file.name.replace('.json', ''),

              total_messages: directJson.length,

              messages: directJson

            };

          }

        } catch (err) { }



        if (!parsed) {

          const lines = text.split('\n');

          parsed = clientSideParseAllChat(lines, file.name.replace('.live_chat.json', '').replace('.json', ''));

        }



        if (!parsed || !parsed.messages || parsed.messages.length === 0) {

          alert('Could not find any live chat messages in this file.');

          return;

        }



        loadDataIntoViewer(parsed, file.name, '📂 Exported JSON File');

        if (el.viewResultsModal) {

          el.viewResultsModal.style.display = 'flex';

          document.body.style.overflow = 'hidden';

        }



      } catch (err) {

        alert(`Failed to parse file: ${err.message}`);

      }

    };

    reader.readAsText(file);

  }



  function loadDataIntoViewer(chatData, title, sourceBadge) {

    state.viewer.data = chatData;



    // Header info

    if (el.vmTypeBadge) el.vmTypeBadge.textContent = sourceBadge || '🔴 Live Stream Chats';

    if (el.vmTitle) el.vmTitle.textContent = title || `Stream Results [${chatData.stream_id || 'Combined'}]`;



    // Populate Stream ID filter dropdown

    const uniqueStreams = Array.from(new Set((chatData.messages || []).map(m => m.stream_id).filter(Boolean)));

    if (el.vmFilterStream) {

      if (uniqueStreams.length > 1) {

        if (el.vmStreamFilterGroup) el.vmStreamFilterGroup.style.display = 'flex';

        el.vmFilterStream.innerHTML = `<option value="all">All Streams (${uniqueStreams.length})</option>` +

          uniqueStreams.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');

      } else if (uniqueStreams.length === 1) {

        if (el.vmStreamFilterGroup) el.vmStreamFilterGroup.style.display = 'flex';

        el.vmFilterStream.innerHTML = `<option value="all">Stream: ${escapeHtml(uniqueStreams[0])}</option>`;

      } else {

        if (el.vmStreamFilterGroup) el.vmStreamFilterGroup.style.display = 'none';

      }

    }



    // Role / Min Amount visibility based on whether it is comments or chats

    const isComments = state.viewer.sourceType === 'comments';

    if (el.vmRoleFilterGroup) el.vmRoleFilterGroup.style.display = isComments ? 'none' : 'flex';

    if (el.vmMinAmountFilterGroup) el.vmMinAmountFilterGroup.style.display = isComments ? 'none' : 'flex';



    // Counts for quick pills

    let scCount = 0, memCount = 0, jewelsCount = 0, normalCount = 0;

    (chatData.messages || []).forEach(m => {

      if (m.event_type === 'SUPERCHAT' || m.event_type === 'STICKER') scCount++;

      else if (m.event_type === 'MEMBERSHIP' || m.event_type === 'GIFT') memCount++;

      else if (m.event_type === 'JEWELS') jewelsCount++;

      else normalCount++;

    });



    if (el.vmPillAll) el.vmPillAll.textContent = (chatData.messages || []).length.toLocaleString();

    if (el.vmPillSc) el.vmPillSc.textContent = scCount.toLocaleString();

    if (el.vmPillMem) el.vmPillMem.textContent = memCount.toLocaleString();

    if (el.vmPillJewels) el.vmPillJewels.textContent = jewelsCount.toLocaleString();

    if (el.vmPillNormal) el.vmPillNormal.textContent = normalCount.toLocaleString();



    resetViewerFilters();

  }



  function resetViewerFilters() {

    state.viewer.filters = {

      streamId: 'all',

      event: 'all',

      role: 'all',

      minAmount: 0,

      sort: 'time-asc',

      searchQuery: ''

    };



    if (el.vmQuickBar) {

      el.vmQuickBar.querySelectorAll('.vm-pill').forEach(p => {

        p.classList.toggle('active', p.dataset.eventFilter === 'all');

      });

    }



    if (el.vmFilterStream) el.vmFilterStream.value = 'all';

    if (el.vmFilterRole) el.vmFilterRole.value = 'all';

    if (el.vmFilterMinAmount) el.vmFilterMinAmount.value = '0';

    if (el.vmFilterSort) el.vmFilterSort.value = 'time-asc';

    if (el.vmSearchInput) el.vmSearchInput.value = '';

    if (el.vmSearchClearBtn) el.vmSearchClearBtn.style.display = 'none';



    applyViewerFilters();

  }



  function applyViewerFilters() {

    if (!state.viewer.data || !state.viewer.data.messages) return;

    const all = state.viewer.data.messages;

    const f = state.viewer.filters;



    let filtered = all.filter(m => {

      // 1. Stream ID filter

      if (f.streamId && f.streamId !== 'all' && m.stream_id && m.stream_id !== f.streamId) return false;



      // 2. Event Type filter

      if (f.event === 'SUPERCHAT' && m.event_type !== 'SUPERCHAT' && m.event_type !== 'STICKER') return false;

      if (f.event === 'MEMBERSHIP' && m.event_type !== 'MEMBERSHIP' && m.event_type !== 'GIFT') return false;

      if (f.event === 'JEWELS' && m.event_type !== 'JEWELS') return false;

      if (f.event === 'CHAT' && m.event_type !== 'CHAT' && m.event_type !== 'COMMENT') return false;



      // 3. Role / Badge filter

      if (f.role !== 'all') {

        const badges = m.badges || [];

        if (f.role === 'OWNER' && !badges.includes('OWNER')) return false;

        if (f.role === 'MODERATOR' && !badges.includes('MODERATOR')) return false;

        if (f.role === 'MEMBER' && !badges.includes('MEMBER')) return false;

        if (f.role === 'VERIFIED' && !badges.includes('VERIFIED')) return false;

        if (f.role === 'REGULAR' && badges.length > 0) return false;

      }



      // 4. Min Superchat Amount filter

      if (f.minAmount > 0) {

        if (m.event_type !== 'SUPERCHAT' && m.event_type !== 'STICKER') return false;

        const amt = extractNumericAmount(m.amount || m.details || m.badge_label);

        if (amt < f.minAmount) return false;

      }



      // 5. Search Query

      if (f.searchQuery) {

        const q = f.searchQuery;

        const inAuthor = (m.author || '').toLowerCase().includes(q);

        const inMsg = (m.message || '').toLowerCase().includes(q);

        const inStream = (m.stream_id || '').toLowerCase().includes(q);

        const inDetails = (m.details || '').toLowerCase().includes(q);

        if (!inAuthor && !inMsg && !inStream && !inDetails) return false;

      }



      return true;

    });



    // 6. Sorting

    if (f.sort === 'time-asc') {

      filtered.sort((a, b) => a.idx - b.idx);

    } else if (f.sort === 'time-desc') {

      filtered.sort((a, b) => b.idx - a.idx);

    } else if (f.sort === 'sc-desc') {

      filtered.sort((a, b) => extractNumericAmount(b.amount || b.details) - extractNumericAmount(a.amount || a.details) || a.idx - b.idx);

    } else if (f.sort === 'author-asc') {

      filtered.sort((a, b) => (a.author || '').localeCompare(b.author || ''));

    } else if (f.sort === 'events-first') {

      const isEv = (x) => x.event_type !== 'CHAT' && x.event_type !== 'COMMENT' ? 1 : 0;

      filtered.sort((a, b) => isEv(b) - isEv(a) || a.idx - b.idx);

    }



    state.viewer.filteredMessages = filtered;



    // Update Counter & Footer

    if (el.vmCounter) {

      el.vmCounter.textContent = `${filtered.length.toLocaleString()} Messages`;

    }

    if (el.vmFooterStatus) {

      el.vmFooterStatus.textContent = `Showing ${filtered.length.toLocaleString()} of ${all.length.toLocaleString()} messages matching filters`;

    }



    renderViewerTable(filtered);

    renderViewerFeed(filtered);

  }



  function renderViewerTable(messages) {

    if (!el.vmTableBody) return;



    if (messages.length === 0) {

      el.vmTableBody.innerHTML = `

        <tr>

          <td colspan="6" style="text-align: center; padding: 45px 20px; color: var(--text-muted);">

            No messages found matching your active filter combination. Click "Reset" above to clear filters.

          </td>

        </tr>

      `;

      return;

    }



    const maxItems = 200;
    const isTruncated = messages.length > maxItems;
    const slice = isTruncated ? messages.slice(0, maxItems) : messages;

    el.vmTableBody.innerHTML = slice.map(m => {

      let rowClass = '';

      let eventPill = `<span class="event-badge badge-chat">💬 Chat</span>`;



      if (m.event_type === 'SUPERCHAT' || m.event_type === 'STICKER') {

        rowClass = 'row-superchat';

        eventPill = `<span class="event-badge badge-superchat">⭐ ${escapeHtml(m.badge_label || m.details || m.amount || 'Super Chat')}</span>`;

      } else if (m.event_type === 'MEMBERSHIP' || m.event_type === 'GIFT') {

        rowClass = 'row-membership';

        eventPill = `<span class="event-badge badge-membership">💎 ${escapeHtml(m.badge_label || m.details || 'Membership')}</span>`;

      } else if (m.event_type === 'JEWELS') {

        rowClass = 'row-jewels';

        eventPill = `<span class="event-badge badge-jewels">🎁 Jewels</span>`;

      } else if (m.event_type === 'COMMENT') {

        eventPill = `<span class="event-badge badge-chat">💭 Comment ${m.likes ? `(${m.likes} 👍)` : ''}</span>`;

      }



      // Author Badges

      let authorBadgesHtml = '';

      if (m.badges && m.badges.length > 0) {

        if (m.badges.includes('OWNER')) authorBadgesHtml += `<span class="author-badge-icon badge-owner" title="Streamer / Channel Owner">👑</span>`;

        if (m.badges.includes('MODERATOR')) authorBadgesHtml += `<span class="author-badge-icon badge-mod" title="Chat Moderator">🛡️</span>`;

        if (m.badges.includes('MEMBER')) authorBadgesHtml += `<span class="author-badge-icon badge-member" title="Channel Member">💎</span>`;

        if (m.badges.includes('VERIFIED')) authorBadgesHtml += `<span class="author-badge-icon badge-verified" title="Verified Channel">✓</span>`;

      }



      // Stream ID + Title badge
      const streamHtml = formatStreamBadgeHtml(m, true);

      // Clickable timestamp (pre-stream safe)
      const timeHtml = formatTimestampBadgeHtml(m.time, m.stream_id);



      return `

        <tr class="${rowClass}">

          <td class="cell-num">#${m.idx}</td>

          <td>${streamHtml}</td>

          <td>${timeHtml}</td>

          <td>

            <div class="author-cell">

              <span class="author-name" title="${escapeHtml(m.author)}">${escapeHtml(m.author)}</span>

              ${authorBadgesHtml}

            </div>

          </td>

          <td>${eventPill}</td>

          <td class="chat-msg-cell">

            <span class="msg-text">${escapeHtml(m.message || '-')}</span>

          </td>

        </tr>

      `;

    }).join('');

  }



  function renderViewerFeed(messages) {

    if (!el.vmFeedStream) return;



    if (messages.length === 0) {

      el.vmFeedStream.innerHTML = `

        <div style="text-align: center; padding: 40px; color: var(--text-muted);">

          No chat messages to display.

        </div>

      `;

      return;

    }



    const maxFeed = 100;
    const isFeedTruncated = messages.length > maxFeed;
    const feedSlice = isFeedTruncated ? messages.slice(0, maxFeed) : messages;

    el.vmFeedStream.innerHTML = feedSlice.map(m => {

      let badgesHtml = '';

      if (m.badges && m.badges.length > 0) {

        if (m.badges.includes('OWNER')) badgesHtml += `<span title="Streamer">👑</span>`;

        if (m.badges.includes('MODERATOR')) badgesHtml += `<span title="Moderator">🛡️</span>`;

        if (m.badges.includes('MEMBER')) badgesHtml += `<span title="Member">💎</span>`;

        if (m.badges.includes('VERIFIED')) badgesHtml += `<span title="Verified">✓</span>`;

      }



      if (m.event_type === 'SUPERCHAT' || m.event_type === 'STICKER') {

        const amtVal = extractNumericAmount(m.amount || m.details);

        let headerColor = 'sc-amber';

        if (amtVal >= 1000) headerColor = 'sc-red';

        else if (amtVal >= 500) headerColor = 'sc-amber';

        else headerColor = 'sc-green';



        return `

          <div class="feed-msg-row">

            <span class="feed-time">${m.time || '0:00'}</span>

            <div class="feed-body">

              <div class="feed-sc-card">

                <div class="feed-sc-header ${headerColor}">

                  <span>⭐ ${escapeHtml(m.author)} ${badgesHtml}</span>

                  <span>${escapeHtml(m.amount || m.details || 'Super Chat')}</span>

                </div>

                ${m.message && m.message !== '[Super Chat]' && m.message !== '[Super Sticker]' ? `

                  <div class="feed-sc-body">${escapeHtml(m.message)}</div>

                ` : ''}

              </div>

            </div>

          </div>

        `;

      } else if (m.event_type === 'MEMBERSHIP' || m.event_type === 'GIFT') {

        return `

          <div class="feed-msg-row">

            <span class="feed-time">${m.time || '0:00'}</span>

            <div class="feed-body">

              <div class="feed-mem-card">

                <strong style="color:var(--accent-purple);">💎 ${escapeHtml(m.author)}</strong> ${badgesHtml}:

                <span>${escapeHtml(m.message || m.details || 'Joined Channel Membership')}</span>

              </div>

            </div>

          </div>

        `;

      } else if (m.event_type === 'JEWELS') {

        return `

          <div class="feed-msg-row">

            <span class="feed-time">${m.time || '0:00'}</span>

            <div class="feed-body">

              <div class="feed-jewel-card">

                <strong style="color:var(--accent-amber);">🎁 ${escapeHtml(m.author)}:</strong>

                <span>${escapeHtml(m.message || 'Sent YouTube Jewels Gift')}</span>

              </div>

            </div>

          </div>

        `;

      } else {

        return `

          <div class="feed-msg-row">

            <span class="feed-time">${m.time || '0:00'}</span>

            <div class="feed-body">

              <div class="feed-header">

                <span class="feed-author">${escapeHtml(m.author)}</span>

                ${badgesHtml}

                <span style="color:var(--text-muted); font-size:0.85rem;">:</span>

                <span class="feed-text">${escapeHtml(m.message || '')}</span>

              </div>

            </div>

          </div>

        `;

      }

    }).join('');

  }



  function copyVisibleRowsToClipboard() {

    const list = state.viewer.filteredMessages || [];

    if (list.length === 0) {

      alert('No rows currently visible to copy.');

      return;

    }



    const header = ['#', 'Stream ID', 'Time', 'Author', 'Event Type', 'Message Content'].join('\t');

    const rows = list.map(m => [

      m.idx,

      m.stream_id || '-',

      m.time || '-',

      m.author || '-',

      m.event_type || '-',

      (m.message || '').replace(/[\r\n\t]+/g, ' ')

    ].join('\t'));



    const text = [header, ...rows].join('\n');

    navigator.clipboard.writeText(text).then(() => {

      const orig = el.vmCopyVisibleBtn.innerHTML;

      el.vmCopyVisibleBtn.innerHTML = '<span>✓ Copied to Clipboard!</span>';

      setTimeout(() => {

        el.vmCopyVisibleBtn.innerHTML = orig;

      }, 1800);

    }).catch(err => {

      alert(`Could not copy to clipboard: ${err.message}`);

    });

  }



  // ─────────────────────────────────────────────

  // 6. RENDER LIVE CHAT REPORT (URL EXTRACTOR)

  // ─────────────────────────────────────────────

  function renderLiveChatReport(data, streamTitle) {

    state.liveChatData = data;

    if (el.resultsChatSection) {

      el.resultsChatSection.style.display = 'block';

      el.resultsChatSection.scrollIntoView({ behavior: 'smooth' });

    }



    if (el.kpiChatTotal) el.kpiChatTotal.textContent = data.total_messages.toLocaleString();

    if (el.kpiChatStreamInfo) el.kpiChatStreamInfo.textContent = streamTitle || `Stream [${data.stream_id}]`;

    if (el.kpiChatUnique) el.kpiChatUnique.textContent = data.unique_chatters.toLocaleString();

    if (el.kpiChatSuperchat) el.kpiChatSuperchat.textContent = `${data.superchats_count} Recorded`;

    if (el.kpiChatMemberships) el.kpiChatMemberships.textContent = `${data.memberships_count} Sponsors`;

    if (el.kpiChatJewels) el.kpiChatJewels.textContent = `${data.jewels_count} Gifts`;



    renderLeaderboardChips();



    if (el.badgeAllChats) el.badgeAllChats.textContent = data.total_messages;

    if (el.badgeScOnly) el.badgeScOnly.textContent = data.superchats_count;

    if (el.badgeMemOnly) el.badgeMemOnly.textContent = data.memberships_count;

    if (el.badgeJewelOnly) el.badgeJewelOnly.textContent = data.jewels_count;



    const modCount = data.messages.filter(m => m.badges && (m.badges.includes('MODERATOR') || m.badges.includes('MEMBER'))).length;

    if (el.badgeModsOnly) el.badgeModsOnly.textContent = modCount;



    applyChatFiltersAndRender();

    renderChatLimitAndResumeBanners();

  }



  function applyChatFiltersAndRender() {

    if (!state.liveChatData) return;

    const all = state.liveChatData.messages;

    const filter = state.activeChatFilter;

    const query = el.chatSearchInput ? el.chatSearchInput.value.toLowerCase().trim() : '';



    let filtered = all.filter(m => {

      if (filter === 'SUPERCHAT' && m.event_type !== 'SUPERCHAT' && m.event_type !== 'STICKER') return false;

      if (filter === 'MEMBERSHIP' && m.event_type !== 'MEMBERSHIP' && m.event_type !== 'GIFT') return false;

      if (filter === 'JEWELS' && m.event_type !== 'JEWELS') return false;

      if (filter === 'MODERATOR' && (!m.badges || (!m.badges.includes('MODERATOR') && !m.badges.includes('MEMBER')))) return false;



      if (query) {

        const inAuthor = (m.author || '').toLowerCase().includes(query);

        const inMsg = (m.message || '').toLowerCase().includes(query);

        const inDetails = (m.details || '').toLowerCase().includes(query);

        return inAuthor || inMsg || inDetails;

      }

      return true;

    });



    const sort = state.activeChatSort;

    if (sort === 'time-asc') {

      filtered.sort((a, b) => a.idx - b.idx);

    } else if (sort === 'time-desc') {

      filtered.sort((a, b) => b.idx - a.idx);

    } else if (sort === 'author-asc') {

      filtered.sort((a, b) => (a.author || '').localeCompare(b.author || ''));

    } else if (sort === 'events-first') {

      const isEv = (x) => x.event_type !== 'CHAT' ? 1 : 0;

      filtered.sort((a, b) => isEv(b) - isEv(a) || a.idx - b.idx);

    }



    state.chatCurrentPage = 1;
    state.filteredMessages = filtered;

    renderChatFeedTable(filtered);

  }



  function renderChatFeedTable(messages) {
    if (!el.chatFeedTableBody) return;

    if (!messages || messages.length === 0) {
      el.chatFeedTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
            No chat messages found matching your active filter.
          </td>
        </tr>
      `;
      if (el.chatFeedPagination) el.chatFeedPagination.style.display = 'none';
      return;
    }

    const pageSize = state.chatPageSize || 100;
    const totalPages = Math.ceil(messages.length / pageSize) || 1;
    if (state.chatCurrentPage > totalPages) state.chatCurrentPage = totalPages;
    if (state.chatCurrentPage < 1) state.chatCurrentPage = 1;

    const startIdx = (state.chatCurrentPage - 1) * pageSize;
    const pageSlice = messages.slice(startIdx, startIdx + pageSize);

    el.chatFeedTableBody.innerHTML = pageSlice.map(m => {
      let rowClass = '';
      let eventPill = `<span class="event-badge badge-chat">Chat</span>`;

      if (m.event_type === 'SUPERCHAT' || m.event_type === 'STICKER') {
        rowClass = 'row-superchat';
        eventPill = `<span class="event-badge badge-superchat">★ ${escapeHtml(m.badge_label || 'Super Chat')}</span>`;
      } else if (m.event_type === 'MEMBERSHIP' || m.event_type === 'GIFT') {
        rowClass = 'row-membership';
        eventPill = `<span class="event-badge badge-membership">💎 ${escapeHtml(m.badge_label || 'Membership')}</span>`;
      } else if (m.event_type === 'JEWELS') {
        rowClass = 'row-jewels';
        eventPill = `<span class="event-badge badge-jewels">🎁 Jewels</span>`;
      }

      let authorBadgesHtml = '';
      if (m.badges && m.badges.length > 0) {
        if (m.badges.includes('OWNER')) authorBadgesHtml += `<span class="author-badge-icon badge-owner" title="Streamer / Channel Owner">👑</span>`;
        if (m.badges.includes('MODERATOR')) authorBadgesHtml += `<span class="author-badge-icon badge-mod" title="Chat Moderator">🛡️</span>`;
        if (m.badges.includes('MEMBER')) authorBadgesHtml += `<span class="author-badge-icon badge-member" title="Channel Member">💎</span>`;
        if (m.badges.includes('VERIFIED')) authorBadgesHtml += `<span class="author-badge-icon badge-verified" title="Verified">✓</span>`;
      }

      const timeHtml = formatTimestampBadgeHtml(m.time, m.stream_id);
      const streamCellHtml = formatStreamBadgeHtml(m, false);

      return `
        <tr class="${rowClass}">
          <td class="cell-num">#${m.idx}</td>
          <td>${timeHtml}</td>
          <td>
            <div class="author-cell">
              <span class="author-name" title="${escapeHtml(m.author)}">${escapeHtml(m.author)}</span>
              ${authorBadgesHtml}
            </div>
          </td>
          <td>${eventPill}</td>
          <td class="chat-msg-cell">
            <span class="msg-text">${escapeHtml(m.message || '-')}</span>
          </td>
          <td>
            ${streamCellHtml}
          </td>
        </tr>
      `;
    }).join('');

    if (el.chatFeedPagination) {
      if (messages.length <= pageSize) {
        el.chatFeedPagination.style.display = 'none';
      } else {
        el.chatFeedPagination.style.display = 'flex';
        const fromItem = startIdx + 1;
        const toItem = Math.min(messages.length, startIdx + pageSlice.length);
        el.chatFeedPagination.innerHTML = `
          <div class="table-pagination-info">
            Showing <strong>${fromItem.toLocaleString()}–${toItem.toLocaleString()}</strong> of <strong>${messages.length.toLocaleString()}</strong> messages
          </div>
          <div class="table-pagination-btns">
            <button type="button" class="btn-page-nav" ${state.chatCurrentPage <= 1 ? 'disabled' : ''} onclick="window.__tmGoChatPage(${state.chatCurrentPage - 1})">◀ Prev</button>
            <span style="font-size: 0.88rem; font-weight: 600; color: var(--text-primary); padding: 0 4px;">Page ${state.chatCurrentPage} of ${totalPages}</span>
            <button type="button" class="btn-page-nav" ${state.chatCurrentPage >= totalPages ? 'disabled' : ''} onclick="window.__tmGoChatPage(${state.chatCurrentPage + 1})">Next ▶</button>
          </div>
        `;
      }
    }
  }

  window.__tmGoChatPage = (p) => {
    state.chatCurrentPage = p;
    renderChatFeedTable(state.filteredMessages || []);
    if (el.chatFeedTable) {
      el.chatFeedTable.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };



  // ─────────────────────────────────────────────

  // 7. RENDER VIDEO COMMENTS REPORT (Tab D)

  // ─────────────────────────────────────────────

  function renderCommentsReport(data) {
    state.commentsData = data;
    state.activeCommReplyFilter = 'all';
    if (el.commRepliesFilterSelect) el.commRepliesFilterSelect.value = 'all';

    if (el.resultsCommentsSection) {
      el.resultsCommentsSection.style.display = 'block';
      el.resultsCommentsSection.scrollIntoView({ behavior: 'smooth' });
    }

    if (el.kpiCommTotal) el.kpiCommTotal.textContent = data.total_comments.toLocaleString();
    if (el.kpiCommVideoTitle) el.kpiCommVideoTitle.textContent = data.title || `Video [${data.video_id}]`;
    if (el.kpiCommUnique) el.kpiCommUnique.textContent = data.unique_commenters.toLocaleString();
    if (el.kpiCommTotalLikes) el.kpiCommTotalLikes.textContent = data.total_likes.toLocaleString();

    if (data.comments && data.comments.length > 0) {
      const topLiked = [...data.comments].sort((a, b) => b.likes - a.likes)[0];
      if (el.kpiCommTopLikes) el.kpiCommTopLikes.textContent = `${topLiked.likes_display || topLiked.likes} Likes`;
      if (el.kpiCommTopAuthor) el.kpiCommTopAuthor.textContent = `${topLiked.author}`;
    }

    applyCommentsFiltersAndRender();
  }

  function applyCommentsFiltersAndRender() {
    if (!state.commentsData) return;

    const all = state.commentsData.comments || [];
    const mainCount = all.filter((c) => !c.parent_comment_id && !c.is_reply).length;
    const replyCount = all.length - mainCount;

    if (el.commRepliesFilterSelect) {
      const opts = el.commRepliesFilterSelect.options;
      if (opts[0]) opts[0].textContent = `All (Comments + Replies): ${all.length.toLocaleString()} (${mainCount.toLocaleString()} main + ${replyCount.toLocaleString()} replies)`;
      if (opts[1]) opts[1].textContent = `Main Comments Only (No Replies): ${mainCount.toLocaleString()}`;
      if (opts[2]) opts[2].textContent = `Reply Messages Only: ${replyCount.toLocaleString()}`;
    }

    const rFilter = state.activeCommReplyFilter || 'all';
    const query = el.commSearchInput ? el.commSearchInput.value.toLowerCase().trim() : '';

    let filtered = all.filter((c) => {
      const isRep = Boolean(c.parent_comment_id || c.is_reply);
      if (rFilter === 'main' && isRep) return false;
      if (rFilter === 'replies' && !isRep) return false;
      if (query) {
        return (c.author || '').toLowerCase().includes(query) || (c.text || '').toLowerCase().includes(query);
      }
      return true;
    });

    if (el.commPreDownloadReplySummary) {
      if (rFilter === 'main') {
        el.commPreDownloadReplySummary.textContent = `Download Ready: ${filtered.length.toLocaleString()} Main Comments Only (Replies Excluded)`;
      } else if (rFilter === 'replies') {
        el.commPreDownloadReplySummary.textContent = `Download Ready: ${filtered.length.toLocaleString()} Reply Messages Only`;
      } else {
        el.commPreDownloadReplySummary.textContent = `Download Ready: ${filtered.length.toLocaleString()} total (${mainCount.toLocaleString()} main + ${replyCount.toLocaleString()} replies)`;
      }
    }

    const sort = state.activeCommSort;
    if (sort === 'likes-desc') {
      filtered.sort((a, b) => b.likes - a.likes);
    } else if (sort === 'newest-first') {
      filtered.sort((a, b) => a.idx - b.idx);
    } else if (sort === 'author-asc') {
      filtered.sort((a, b) => (a.author || '').localeCompare(b.author || ''));
    } else if (sort === 'replies-desc') {
      filtered.sort((a, b) => b.reply_count - a.reply_count);
    }

    state.commCurrentPage = 1;
    state.filteredComments = filtered;

    renderCommentsTable(filtered);
  }

  function renderCommentsTable(comments) {
    if (!el.commentsTableBody) return;

    if (!comments || comments.length === 0) {
      el.commentsTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-muted);">
            No comments found matching your active filter.
          </td>
        </tr>
      `;
      if (el.commentsPagination) el.commentsPagination.style.display = 'none';
      return;
    }

    const parentMap = new Map();
    const loadedReplyCounts = new Map();
    const sourceAll = (state.commentsData && state.commentsData.comments) || comments;
    sourceAll.forEach((item) => {
      if (item.id && !item.parent_comment_id && !item.is_reply) {
        parentMap.set(item.id, item);
      } else if (item.parent_comment_id) {
        loadedReplyCounts.set(item.parent_comment_id, (loadedReplyCounts.get(item.parent_comment_id) || 0) + 1);
      }
    });

    const pageSize = state.commPageSize || 100;
    const totalPages = Math.ceil(comments.length / pageSize) || 1;
    if (state.commCurrentPage > totalPages) state.commCurrentPage = totalPages;
    if (state.commCurrentPage < 1) state.commCurrentPage = 1;

    const startIdx = (state.commCurrentPage - 1) * pageSize;
    const pageSlice = comments.slice(startIdx, startIdx + pageSize);

    el.commentsTableBody.innerHTML = pageSlice.map((c, relIdx) => {
      const avatarHtml = c.author_avatar ? `<img src="${c.author_avatar}" class="comment-avatar" alt="${escapeHtml(c.author)}" loading="lazy">` : `<div class="comment-avatar-placeholder">👤</div>`;
      let badges = '';
      const isRep = Boolean(c.parent_comment_id || c.is_reply);
      if (isRep) badges += `<span class="comm-badge" style="background:rgba(56,189,248,0.14);color:#38bdf8;border:1px solid rgba(56,189,248,0.35);" title="Parent Comment ID: ${escapeHtml(c.parent_comment_id || '')}">↳ Reply</span> `;
      if (c.is_pinned) badges += `<span class="comm-badge pinned" title="Pinned by creator">📌 Pinned</span> `;
      if (c.is_hearted) badges += `<span class="comm-badge hearted" title="Hearted by creator">❤️ Heart</span> `;

      let replyPrefix = '';
      if (isRep) {
        const parentObj = c.parent_comment_id ? parentMap.get(c.parent_comment_id) : null;
        const pAuthor = parentObj?.author ? escapeHtml(parentObj.author) : escapeHtml(String(c.parent_comment_id || '').slice(0, 14) + '…');
        const pSnippet = parentObj?.text ? ` — "${escapeHtml(String(parentObj.text).slice(0, 52))}${String(parentObj.text).length > 52 ? '…' : ''}"` : '';
        replyPrefix = `<div style="font-size:0.76rem;color:#38bdf8;font-weight:600;margin-bottom:3px;">↳ Reply to <strong>${pAuthor}</strong><span style="color:var(--text-muted);font-weight:400;">${pSnippet}</span></div>`;
      }

      const loadedCount = !isRep && c.id ? (loadedReplyCounts.get(c.id) || 0) : 0;
      const replyColHtml = isRep
        ? `<span style="font-size:0.78rem;color:#38bdf8;font-weight:600;">↳ Thread Reply</span>`
        : `<span class="reply-badge">💬 ${c.reply_count || 0}</span>${loadedCount > 0 ? `<div style="font-size:0.72rem;color:#10b981;font-weight:600;margin-top:2px;">✓ ${loadedCount} loaded</div>` : ''}`;

      const rowStyle = isRep ? ' style="background:rgba(56,189,248,0.045);border-left:3px solid #38bdf8;"' : '';

      return `
        <tr${rowStyle}>
          <td class="cell-num">#${startIdx + relIdx + 1}</td>
          <td>
            <div class="commenter-cell" style="${isRep ? 'padding-left:10px;' : ''}">
              ${avatarHtml}
              <div class="commenter-info">
                <span class="commenter-name">${escapeHtml(c.author)}</span>
              </div>
            </div>
          </td>
          <td style="color: var(--text-muted); font-size: 0.85rem;">${escapeHtml(c.published_time || '-')}</td>
          <td>
            <span class="like-badge">❤️ ${c.likes_display || c.likes}</span>
          </td>
          <td>${replyColHtml}</td>
          <td class="comment-text-cell">${replyPrefix}${escapeHtml(c.text)}</td>
          <td>${badges || '<span style="color:var(--text-muted); font-size:0.8rem;">-</span>'}</td>
        </tr>
      `;
    }).join('');

    if (el.commentsPagination) {
      if (comments.length <= pageSize) {
        el.commentsPagination.style.display = 'none';
      } else {
        el.commentsPagination.style.display = 'flex';
        const fromItem = startIdx + 1;
        const toItem = Math.min(comments.length, startIdx + pageSlice.length);
        el.commentsPagination.innerHTML = `
          <div class="table-pagination-info">
            Showing <strong>${fromItem.toLocaleString()}–${toItem.toLocaleString()}</strong> of <strong>${comments.length.toLocaleString()}</strong> comments
          </div>
          <div class="table-pagination-btns">
            <button type="button" class="btn-page-nav" ${state.commCurrentPage <= 1 ? 'disabled' : ''} onclick="window.__tmGoCommPage(${state.commCurrentPage - 1})">◀ Prev</button>
            <span style="font-size: 0.88rem; font-weight: 600; color: var(--text-primary); padding: 0 4px;">Page ${state.commCurrentPage} of ${totalPages}</span>
            <button type="button" class="btn-page-nav" ${state.commCurrentPage >= totalPages ? 'disabled' : ''} onclick="window.__tmGoCommPage(${state.commCurrentPage + 1})">Next ▶</button>
          </div>
        `;
      }
    }
  }

  window.__tmGoCommPage = (p) => {
    state.commCurrentPage = p;
    renderCommentsTable(state.filteredComments || []);
  };



  const KNOWN_CHAT_BOTS = new Set([
    'nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot',
    'wizebot', 'botrix', 'coebot', 'phantombot', 'songlistbot',
    'streamavatars', 'soundalerts', 'kofibot', 'wisebot'
  ]);

  function isBotAuthor(author) {
    if (!author) return false;
    const normalized = String(author).trim().toLowerCase().replace(/^@/, '');
    return KNOWN_CHAT_BOTS.has(normalized);
  }

  function renderLeaderboardChips() {
    const allTop = state.liveChatData?.top_chatters || [];
    if (!allTop.length || !el.leaderboardCard || !el.leaderboardChips) {
      if (el.leaderboardCard) el.leaderboardCard.style.display = 'none';
      return;
    }

    el.leaderboardCard.style.display = 'block';
    if (el.toggleExcludeBotsBtn) {
      el.toggleExcludeBotsBtn.textContent = state.excludeBotsFromLeaderboard ? '🚫 Bots Hidden' : '🤖 Bots Shown';
      el.toggleExcludeBotsBtn.setAttribute('aria-pressed', state.excludeBotsFromLeaderboard ? 'true' : 'false');
    }

    const visibleList = (state.excludeBotsFromLeaderboard ? allTop.filter((c) => !isBotAuthor(c.author)) : allTop).slice(0, 10);
    if (!visibleList.length) {
      el.leaderboardChips.innerHTML = '<div style="color:var(--text-muted); font-size:0.85rem; padding:6px 0;">Only known chat bots found in top chatters. Click "Bots Hidden" to show them.</div>';
      return;
    }

    el.leaderboardChips.innerHTML = visibleList.map((c, idx) => {
      const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
      return `
        <div class="leaderboard-chip ${idx < 3 ? 'top' : ''}" title="${escapeHtml(c.author)}: ${c.count} messages">
          <span class="lb-medal">${medal}</span>
          <span class="lb-author">${escapeHtml(c.author)}</span>
          <span class="lb-count">${c.count} msgs</span>
        </div>
      `;
    }).join('');
  }

  function formatTimestampBadgeHtml(timeStr, streamId) {
    const labelTime = timeStr || '0:00';
    const secs = parseTimestampToSeconds(timeStr);
    if (secs !== null && secs < 0) {
      return `<span class="timestamp-badge" style="background:rgba(148,163,184,0.14); color:var(--text-secondary);" title="Pre-stream chat message before broadcast started (${escapeHtml(labelTime)})">⏱ Pre-stream (${escapeHtml(labelTime)})</span>`;
    }
    if (secs !== null && streamId && String(streamId).length === 11) {
      return `
        <a href="https://www.youtube.com/watch?v=${streamId}&t=${secs}s" target="_blank" class="timestamp-badge" title="Jump to ${escapeHtml(labelTime)} in Video">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          <span>${escapeHtml(labelTime)}</span>
        </a>
      `;
    }
    return `<span class="timestamp-badge">${escapeHtml(labelTime)}</span>`;
  }

  function formatStreamBadgeHtml(m, isModal = false) {
    const sid = m?.stream_id || '';
    if (!sid) return '-';
    const rawTitle = String(
      m.stream_title ||
      (state.liveChatData && state.liveChatData.stream_id === sid ? state.liveChatData.title : '') ||
      ''
    ).trim();
    const shortTitle = rawTitle ? (rawTitle.length > 24 ? `${rawTitle.slice(0, 24).trimEnd()}…` : rawTitle) : '';
    const displayText = shortTitle ? `${shortTitle} (${sid})` : sid;
    const tooltip = rawTitle ? `${rawTitle} [${sid}]` : `Open YouTube stream ${sid}`;
    const cls = isModal ? 'stream-id-badge' : 'stream-vid-badge';
    return `
      <a href="https://www.youtube.com/watch?v=${sid}" target="_blank" class="${cls}" title="${escapeHtml(tooltip)}">
        <span>${escapeHtml(displayText)}</span>
        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
      </a>
    `;
  }

  // ─────────────────────────────────────────────

  // 8. EVENT LISTENERS FOR FILTERS & EXPORTS

  // ─────────────────────────────────────────────

  function initFilterAndExports() {

    // Chat filters

    if (el.chatFilterTabs) {

      el.chatFilterTabs.querySelectorAll('.res-tab-btn').forEach(btn => {

        btn.addEventListener('click', () => {

          el.chatFilterTabs.querySelectorAll('.res-tab-btn').forEach(b => b.classList.remove('active'));

          btn.classList.add('active');

          state.activeChatFilter = btn.dataset.filter;

          applyChatFiltersAndRender();

        });

      });

    }



    function debounceFilter(fn, ms = 180) {
      let t = null;
      return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms);
      };
    }

    if (el.chatSearchInput) el.chatSearchInput.addEventListener('input', debounceFilter(applyChatFiltersAndRender, 180));

    if (el.chatSortSelect) {

      el.chatSortSelect.addEventListener('change', (e) => {

        state.activeChatSort = e.target.value;

        applyChatFiltersAndRender();

      });

    }



    // Pre-fetch & pre-download Reply Thread selection sync
    const syncReplyCheckUI = (checkedVal) => {
      const val = Boolean(checkedVal);
      if (el.commIncludeRepliesCheck) el.commIncludeRepliesCheck.checked = val;
      if (el.batchIncludeRepliesCheck) el.batchIncludeRepliesCheck.checked = val;
      if (el.commReplyModeBothBtn) {
        el.commReplyModeBothBtn.style.borderColor = val ? '#ff0033' : 'var(--border-color)';
        el.commReplyModeBothBtn.style.background = val ? 'rgba(255,0,51,0.16)' : 'transparent';
        el.commReplyModeBothBtn.style.color = val ? '#ff4d6d' : 'var(--text-secondary)';
        el.commReplyModeBothBtn.textContent = val ? '✓ Comments + Replies' : 'Comments + Replies';
      }
      if (el.commReplyModeMainBtn) {
        el.commReplyModeMainBtn.style.borderColor = !val ? '#ff0033' : 'var(--border-color)';
        el.commReplyModeMainBtn.style.background = !val ? 'rgba(255,0,51,0.16)' : 'transparent';
        el.commReplyModeMainBtn.style.color = !val ? '#ff4d6d' : 'var(--text-secondary)';
        el.commReplyModeMainBtn.textContent = !val ? '✓ Main Comments Only' : 'Main Comments Only';
      }
    };
    if (el.commIncludeRepliesCheck) {
      el.commIncludeRepliesCheck.addEventListener('change', (e) => syncReplyCheckUI(e.target.checked));
    }
    if (el.batchIncludeRepliesCheck) {
      el.batchIncludeRepliesCheck.addEventListener('change', (e) => syncReplyCheckUI(e.target.checked));
    }
    if (el.commReplyModeBothBtn) {
      el.commReplyModeBothBtn.addEventListener('click', () => syncReplyCheckUI(true));
    }
    if (el.commReplyModeMainBtn) {
      el.commReplyModeMainBtn.addEventListener('click', () => syncReplyCheckUI(false));
    }

    // Comments filters
    if (el.commSearchInput) el.commSearchInput.addEventListener('input', debounceFilter(applyCommentsFiltersAndRender, 180));

    if (el.commRepliesFilterSelect) {
      el.commRepliesFilterSelect.addEventListener('change', (e) => {
        state.activeCommReplyFilter = e.target.value || 'all';
        applyCommentsFiltersAndRender();
      });
    }

    if (el.commSortSelect) {
      el.commSortSelect.addEventListener('change', (e) => {
        state.activeCommSort = e.target.value;
        applyCommentsFiltersAndRender();
      });
    }



    if (el.toggleExcludeBotsBtn) {
      el.toggleExcludeBotsBtn.addEventListener('click', () => {
        state.excludeBotsFromLeaderboard = !state.excludeBotsFromLeaderboard;
        renderLeaderboardChips();
      });
    }

    // Chat exports

    if (el.exportChatExcelBtn) el.exportChatExcelBtn.addEventListener('click', () => exportChatToExcel(state.filteredMessages, state.liveChatData));

    if (el.exportChatTxtBtn) el.exportChatTxtBtn.addEventListener('click', () => exportChatToTxt(state.filteredMessages, state.liveChatData));

    if (el.exportChatCsvBtn) el.exportChatCsvBtn.addEventListener('click', () => exportChatToCsv(state.filteredMessages, state.liveChatData));

    if (el.exportChatJsonBtn) el.exportChatJsonBtn.addEventListener('click', () => exportChatToJson(state.liveChatData));



    // Comments exports

    if (el.exportCommExcelBtn) el.exportCommExcelBtn.addEventListener('click', exportCommToExcel);

    if (el.exportCommTxtBtn) el.exportCommTxtBtn.addEventListener('click', exportCommToTxt);

    if (el.exportCommCsvBtn) el.exportCommCsvBtn.addEventListener('click', exportCommToCsv);

    if (el.exportCommJsonBtn) el.exportCommJsonBtn.addEventListener('click', exportCommToJson);

  }



  // Viewer Filtered Exports

  function exportViewerFilteredExcel() {

    if (!state.viewer.data) return;

    const msgs = state.viewer.filteredMessages.length > 0 ? state.viewer.filteredMessages : state.viewer.data.messages;

    exportChatToExcel(msgs, { stream_id: `view_${state.viewer.data.stream_id || 'filtered'}` });

  }



  function exportViewerFilteredTxt() {

    if (!state.viewer.data) return;

    const msgs = state.viewer.filteredMessages.length > 0 ? state.viewer.filteredMessages : state.viewer.data.messages;

    exportChatToTxt(msgs, { stream_id: `view_${state.viewer.data.stream_id || 'filtered'}` });

  }



  function exportViewerFilteredCsv() {

    if (!state.viewer.data) return;

    const msgs = state.viewer.filteredMessages.length > 0 ? state.viewer.filteredMessages : state.viewer.data.messages;

    exportChatToCsv(msgs, { stream_id: `view_${state.viewer.data.stream_id || 'filtered'}` });

  }



  function exportViewerFilteredJson() {

    if (!state.viewer.data) return;

    const msgs = state.viewer.filteredMessages.length > 0 ? state.viewer.filteredMessages : state.viewer.data.messages;

    const exportObj = {

      stream_id: state.viewer.data.stream_id || 'view_export',

      total_messages: msgs.length,

      filtered: true,

      messages: msgs

    };

    downloadBlob(JSON.stringify(exportObj, null, 2), `TubeMetrix_ViewExport_${exportObj.stream_id}.json`, 'application/json');

  }



  // ─────────────────────────────────────────────

  // 9. EXPORT SUITE IMPLEMENTATIONS

  // ─────────────────────────────────────────────

  function downloadBlob(content, filename, mimeType) {

    const blob = new Blob([content], { type: mimeType });

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');

    a.href = url;

    a.download = filename;

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);

  }



  function buildXlsxBytes(aoa, sheetName) {
    if (!(window.XLSX && window.XLSX.utils && typeof window.XLSX.write === 'function')) return null;
    const ws = window.XLSX.utils.aoa_to_sheet(aoa);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'Export').slice(0, 31));
    const arr = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Uint8Array(arr);
  }

  function exportAoaToXlsx(aoa, sheetName, fileStem, fallbackHtmlFn) {
    if (window.XLSX && window.XLSX.utils && typeof window.XLSX.writeFile === 'function') {
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'Export').slice(0, 31));
      window.XLSX.writeFile(wb, `${fileStem}.xlsx`);
      return;
    }
    if (typeof fallbackHtmlFn === 'function') {
      downloadBlob(fallbackHtmlFn(), `${fileStem}.xls`, 'application/vnd.ms-excel');
    }
  }

  function buildChatAoa(messagesList, metaData) {
    const msgs = Array.isArray(messagesList) ? messagesList : [];
    const fallbackTitle = (metaData && metaData.title) || '';
    const rows = [['Count', 'Timestamp', 'Author', 'Badges', 'EventType', 'Details', 'Message', 'StreamTitle', 'StreamID']];
    msgs.forEach((m) => {
      rows.push([
        m.idx,
        m.time || '',
        m.author || '',
        (m.badges || []).join('; '),
        m.event_type || 'CHAT',
        m.details || '',
        m.message || '',
        m.stream_title || fallbackTitle,
        m.stream_id || ''
      ]);
    });
    return rows;
  }

  function buildCommAoa(commentsList, metaData) {
    const comms = Array.isArray(commentsList) ? commentsList : [];
    const fallbackTitle = (metaData && metaData.title) || '';
    const rows = [['Count', 'Author', 'ChannelID', 'PublishedTime', 'Likes', 'Replies', 'ParentCommentID', 'IsPinned', 'IsHearted', 'Text', 'VideoTitle', 'VideoID']];
    comms.forEach((c) => {
      rows.push([
        c.idx,
        c.author || '',
        c.author_id || '',
        c.published_time || '',
        Number(c.likes || 0),
        Number(c.reply_count || 0),
        c.parent_comment_id || '',
        Boolean(c.is_pinned),
        Boolean(c.is_hearted),
        c.text || '',
        c.video_title || fallbackTitle,
        c.video_id || c.stream_id || ''
      ]);
    });
    return rows;
  }

  function buildChatExcelHtml(messagesList, metaData) {

    const msgs = Array.isArray(messagesList) ? messagesList : [];

    const title = (metaData && metaData.stream_id) ? metaData.stream_id : 'stream_chat';

    const fallbackTitle = (metaData && metaData.title) || '';

    return `

    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">

    <head><meta charset="utf-8"></head>

    <body>

      <h2>TubeMetrix — YouTube Live Chat Report</h2>

      <p>Stream: ${escapeHtml(fallbackTitle || title)} | Total Messages: ${msgs.length}</p>

      <table border="1">

        <tr style="background:#cc0000; color:#fff; font-weight:bold;">

          <th># Count</th><th>Time</th><th>Author</th><th>Badges</th><th>Event Type</th><th>Details</th><th>Message Content</th><th>Stream Title</th><th>Stream ID</th>

        </tr>

        ${msgs.map(m => `

          <tr ${m.event_type !== 'CHAT' ? 'style="background:#fffbeb; font-weight:bold;"' : ''}>

            <td>${m.idx}</td>

            <td>${escapeHtml(m.time)}</td>

            <td>${escapeHtml(m.author)}</td>

            <td>${escapeHtml((m.badges || []).join(', '))}</td>

            <td>${escapeHtml(m.event_type)}</td>

            <td>${escapeHtml(m.details || '')}</td>

            <td>${escapeHtml(m.message)}</td>

            <td>${escapeHtml(m.stream_title || fallbackTitle)}</td>

            <td>${escapeHtml(m.stream_id || '')}</td>

          </tr>

        `).join('')}

      </table>

    </body></html>`;

  }



  function exportChatToExcel(messagesList, metaData) {

    if (!messagesList || messagesList.length === 0) {

      alert('No chat messages to export.');

      return;

    }

    const title = (metaData && metaData.stream_id) ? metaData.stream_id : 'stream_chat';

    exportAoaToXlsx(buildChatAoa(messagesList, metaData), 'Live Chat', `TubeMetrix_Chat_${title}`, () => buildChatExcelHtml(messagesList, metaData));

  }



  function buildChatTxtText(messagesList, metaData) {

    const msgs = Array.isArray(messagesList) ? messagesList : [];

    const title = (metaData && metaData.stream_id) ? metaData.stream_id : 'stream_chat';

    const lines = [

      `================================================================================`,

      ` TubeMetrix — YOUTUBE LIVE CHAT REPLAY EXPORT`,

      ` Stream ID: ${title} | Total Exported Messages: ${msgs.length}`,

      ` Generated: ${new Date().toLocaleString()}`,

      `================================================================================`,

      ''

    ];

    msgs.forEach(m => {

      const prefix = m.event_type !== 'CHAT' ? `[${m.event_type}: ${m.badge_label || m.details}] ` : '';

      lines.push(`[${m.time || '0:00'}] [${m.author}] ${prefix}${m.message}`);

    });

    return lines.join('\n');

  }



  function exportChatToTxt(messagesList, metaData) {

    if (!messagesList || messagesList.length === 0) {

      alert('No chat messages to export.');

      return;

    }

    const title = (metaData && metaData.stream_id) ? metaData.stream_id : 'stream_chat';

    downloadBlob(buildChatTxtText(messagesList, metaData), `TubeMetrix_Chat_${title}.txt`, 'text/plain;charset=utf-8');

  }



  function buildChatCsvText(messagesList, metaData) {

    const msgs = Array.isArray(messagesList) ? messagesList : [];

    const fallbackTitle = (metaData && metaData.title) || '';

    const csv = ['Count,Timestamp,Author,Badges,EventType,Details,Message,StreamTitle,StreamID'];

    msgs.forEach(m => {

      const row = [

        m.idx,

        `"${(m.time || '').replace(/"/g, '""')}"`,

        `"${(m.author || '').replace(/"/g, '""')}"`,

        `"${((m.badges || []).join('; ')).replace(/"/g, '""')}"`,

        m.event_type,

        `"${(m.details || '').replace(/"/g, '""')}"`,

        `"${(m.message || '').replace(/"/g, '""')}"`,

        `"${(m.stream_title || fallbackTitle).replace(/"/g, '""')}"`,

        m.stream_id || ''

      ];

      csv.push(row.join(','));

    });

    return '\uFEFF' + csv.join('\n');

  }



  function exportChatToCsv(messagesList, metaData) {

    if (!messagesList || messagesList.length === 0) {

      alert('No chat messages to export.');

      return;

    }

    const title = (metaData && metaData.stream_id) ? metaData.stream_id : 'stream_chat';

    downloadBlob(buildChatCsvText(messagesList, metaData), `TubeMetrix_Chat_${title}.csv`, 'text/csv;charset=utf-8');

  }



  function exportChatToJson(dataObj) {

    if (!dataObj) return;

    const jsonStr = JSON.stringify(dataObj, null, 2);

    downloadBlob(jsonStr, `TubeMetrix_Chat_${dataObj.stream_id || 'export'}.json`, 'application/json');

  }



  function buildCommExcelHtml(commentsList, metaData) {

    const comms = Array.isArray(commentsList) ? commentsList : [];

    const title = (metaData && metaData.video_id) ? metaData.video_id : 'comments';

    const fallbackTitle = (metaData && metaData.title) || '';

    return `

    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">

    <head><meta charset="utf-8"></head>

    <body>

      <h2>TubeMetrix — YouTube Video Comments Export</h2>

      <p>Video: ${escapeHtml(fallbackTitle || title)} | Total Comments: ${comms.length}</p>

      <table border="1">

        <tr style="background:#cc0000; color:#fff; font-weight:bold;">

          <th># Count</th><th>Author</th><th>Channel ID</th><th>Published</th><th>Likes</th><th>Replies</th><th>Parent Comment ID</th><th>Is Pinned</th><th>Is Hearted</th><th>Comment Text</th><th>Video Title</th><th>Video ID</th>

        </tr>

        ${comms.map(c => `

          <tr>

            <td>${c.idx}</td>

            <td>${escapeHtml(c.author)}</td>

            <td>${escapeHtml(c.author_id || '')}</td>

            <td>${escapeHtml(c.published_time || '')}</td>

            <td>${c.likes || 0}</td>

            <td>${c.reply_count || 0}</td>

            <td>${escapeHtml(c.parent_comment_id || '')}</td>

            <td>${c.is_pinned ? 'Yes' : 'No'}</td>

            <td>${c.is_hearted ? 'Yes' : 'No'}</td>

            <td>${escapeHtml(c.text || '')}</td>

            <td>${escapeHtml(c.video_title || fallbackTitle)}</td>

            <td>${escapeHtml(c.video_id || c.stream_id || '')}</td>

          </tr>

        `).join('')}

      </table>

    </body></html>`;

  }



  function getSelectedCommentsForExport() {
    if (!state.commentsData) return [];
    const base = Array.isArray(state.filteredComments) ? state.filteredComments : (state.commentsData.comments || []);
    return base.map((c, idx) => ({ ...c, idx: idx + 1 }));
  }

  function exportCommToExcel() {
    const comms = getSelectedCommentsForExport();
    if (!comms.length) {
      alert('No comments match your active selection to export.');
      return;
    }
    const title = state.commentsData.video_id || 'comments';
    const metaOut = { ...state.commentsData, total_comments: comms.length };
    exportAoaToXlsx(buildCommAoa(comms, metaOut), 'Video Comments', `TubeMetrix_Comments_${title}`, () => buildCommExcelHtml(comms, metaOut));
  }



  function buildCommTxtText(commentsList, metaData) {

    const comms = Array.isArray(commentsList) ? commentsList : [];

    const title = (metaData && metaData.video_id) ? metaData.video_id : 'comments';

    const lines = [

      `================================================================================`,

      ` TubeMetrix — YOUTUBE VIDEO COMMENTS EXPORT`,

      ` Video: ${(metaData && metaData.title) || title} (${title})`,

      ` Total Comments: ${comms.length}`,

      ` Generated: ${new Date().toLocaleString()}`,

      `================================================================================`,

      ''

    ];

    comms.forEach(c => {

      const flags = [];
      if (c.parent_comment_id) flags.push(`↳ Reply to ${c.parent_comment_id}`);
      if (c.is_pinned) flags.push('📌 Pinned');
      if (c.is_hearted) flags.push('❤️ Heart');
      const flagSuffix = flags.length ? ` [${flags.join(' | ')}]` : '';

      lines.push(`[#${c.idx}] [${c.published_time}] ${c.author} (Likes: ${c.likes_display || c.likes}, Replies: ${c.reply_count})${flagSuffix}:`);

      lines.push(`${c.text}`);

      lines.push('--------------------------------------------------------------------------------');

    });

    return lines.join('\n');

  }



  function exportCommToTxt() {
    const comms = getSelectedCommentsForExport();
    if (!comms.length) {
      alert('No comments match your active selection to export.');
      return;
    }
    const title = state.commentsData.video_id || 'comments';
    downloadBlob(buildCommTxtText(comms, { ...state.commentsData, total_comments: comms.length }), `TubeMetrix_Comments_${title}.txt`, 'text/plain;charset=utf-8');
  }



  function buildCommCsvText(commentsList, metaData) {

    const comms = Array.isArray(commentsList) ? commentsList : [];

    const fallbackTitle = (metaData && metaData.title) || '';

    const csv = ['Count,Author,ChannelID,PublishedTime,Likes,Replies,ParentCommentID,IsPinned,IsHearted,Text,VideoTitle,VideoID'];

    comms.forEach(c => {

      csv.push([

        c.idx,

        `"${(c.author || '').replace(/"/g, '""')}"`,

        c.author_id || '',

        `"${(c.published_time || '').replace(/"/g, '""')}"`,

        c.likes || 0,

        c.reply_count || 0,

        `"${String(c.parent_comment_id || '').replace(/"/g, '""')}"`,

        c.is_pinned ? 'true' : 'false',

        c.is_hearted ? 'true' : 'false',

        `"${(c.text || '').replace(/"/g, '""')}"`,

        `"${(c.video_title || fallbackTitle).replace(/"/g, '""')}"`,

        c.video_id || c.stream_id || ''

      ].join(','));

    });

    return '\uFEFF' + csv.join('\n');

  }



  function exportCommToCsv() {
    const comms = getSelectedCommentsForExport();
    if (!comms.length) {
      alert('No comments match your active selection to export.');
      return;
    }
    const title = state.commentsData.video_id || 'comments';
    downloadBlob(buildCommCsvText(comms, { ...state.commentsData, total_comments: comms.length }), `TubeMetrix_Comments_${title}.csv`, 'text/csv;charset=utf-8');
  }

  function exportCommToJson() {
    const comms = getSelectedCommentsForExport();
    if (!comms.length) {
      alert('No comments match your active selection to export.');
      return;
    }
    const payload = {
      ...state.commentsData,
      reply_filter: state.activeCommReplyFilter || 'all',
      total_comments: comms.length,
      comments: comms,
    };
    downloadBlob(JSON.stringify(payload, null, 2), `TubeMetrix_Comments_${state.commentsData.video_id || 'export'}.json`, 'application/json');
  }



  // Strictly builds 4-format ZIP bundle entries using ONLY unlocked items (zero lockedTail leakage)

  function buildChatOrCommentsBundleFiles(reportData, isComments = false, title = '') {

    if (!reportData) return null;

    if (isComments) {

      const comms = Array.isArray(reportData.comments) ? reportData.comments : [];

      if (!comms.length) return null;

      const safeReport = {

        ...reportData,

        title: title || reportData.title || `Video [${reportData.video_id || 'Comments'}]`,

        comments: comms,

        total_comments: comms.length,

      };

      const xlsxBytes = buildXlsxBytes(buildCommAoa(comms, safeReport), 'Video Comments');

      return [

        { name: 'TubeMetrix_Comments_Report.json', content: JSON.stringify(safeReport, null, 2) },

        xlsxBytes
          ? { name: 'TubeMetrix_Comments_Report.xlsx', content: xlsxBytes }
          : { name: 'TubeMetrix_Comments_Report.xls', content: buildCommExcelHtml(comms, safeReport) },

        { name: 'TubeMetrix_Comments_Log.txt', content: buildCommTxtText(comms, safeReport) },

        { name: 'TubeMetrix_Comments_Data.csv', content: buildCommCsvText(comms, safeReport) },

      ];

    }

    const msgs = Array.isArray(reportData.messages) ? reportData.messages : [];

    if (!msgs.length) return null;

    const safeReport = {

      ...reportData,

      title: title || reportData.title || `Stream [${reportData.stream_id || 'Chat'}]`,

      messages: msgs,

      total_messages: msgs.length,

    };

    const chatXlsxBytes = buildXlsxBytes(buildChatAoa(msgs, safeReport), 'Live Chat');

    return [

      { name: 'TubeMetrix_LiveChat_Report.json', content: JSON.stringify(safeReport, null, 2) },

      chatXlsxBytes
        ? { name: 'TubeMetrix_LiveChat_Report.xlsx', content: chatXlsxBytes }
        : { name: 'TubeMetrix_LiveChat_Report.xls', content: buildChatExcelHtml(msgs, safeReport) },

      { name: 'TubeMetrix_LiveChat_Log.txt', content: buildChatTxtText(msgs, safeReport) },

      { name: 'TubeMetrix_LiveChat_Data.csv', content: buildChatCsvText(msgs, safeReport) },

    ];

  }



  // ─────────────────────────────────────────────

  // 10. CLIENT-SIDE JSON LINES PARSER (.live_chat.json)

  // ─────────────────────────────────────────────

  function clientSideParseAllChat(lines, vid) {

    const messages = [];

    const seenIds = new Set();

    const userMsgCounts = {};

    const uniqueChatters = new Set();

    let scCount = 0, memCount = 0, jewelCount = 0;



    function extractText(obj) {

      if (!obj) return '';

      if (typeof obj === 'string') return obj.trim();

      if (obj.simpleText) return String(obj.simpleText).trim();

      if (Array.isArray(obj.runs)) {

        return obj.runs.map(r => r.text || (r.emoji ? (r.emoji.shortcuts ? r.emoji.shortcuts[0] : 'emoji') : '')).join('').trim();

      }

      return '';

    }



    function extractBadges(badges) {

      const res = [];

      if (!Array.isArray(badges)) return res;

      badges.forEach(b => {

        const ren = b.liveChatAuthorBadgeRenderer;

        if (!ren) return;

        const tt = (ren.tooltip || '').toLowerCase();

        const icon = (ren.icon ? ren.icon.iconType : '').toLowerCase();

        if (tt.includes('moderator') || icon.includes('moderator')) res.push('MODERATOR');

        else if (tt.includes('member') || ren.customThumbnail) res.push('MEMBER');

        else if (tt.includes('owner') || icon.includes('owner')) res.push('OWNER');

        else if (tt.includes('verified')) res.push('VERIFIED');

        else if (ren.tooltip) res.push(ren.tooltip);

      });

      return res;

    }



    function walk(obj, timeOffset = '') {

      if (!obj || typeof obj !== 'object') return;



      if (obj.replayChatItemAction) {

        const act = obj.replayChatItemAction;

        let t = timeOffset;

        if (act.videoOffsetTimeMsec && !t) {

          const rawSecs = Math.trunc(parseInt(act.videoOffsetTimeMsec, 10) / 1000);
          const secs = Math.abs(rawSecs);

          const s = secs % 60;

          const m = Math.floor(secs / 60) % 60;

          const h = Math.floor(secs / 3600);

          t = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;

        }

        if (Array.isArray(act.actions)) {

          act.actions.forEach(a => walk(a, t));

        }

        return;

      }



      if (obj.addLiveChatTickerItemAction || obj.addBannerToLiveChatCommand) return;

      if (obj.addChatItemAction && obj.addChatItemAction.item) {

        processItem(obj.addChatItemAction.item, timeOffset);

        return;

      }



      const keys = ['liveChatTextMessageRenderer', 'liveChatPaidMessageRenderer', 'liveChatPaidStickerRenderer', 'liveChatMembershipItemRenderer', 'liveChatSponsorshipsGiftPurchaseAnnouncementRenderer', 'giftMessageViewModel'];

      for (const k of keys) {

        if (obj[k]) {

          processItem({ [k]: obj[k] }, timeOffset);

          return;

        }

      }



      if (Array.isArray(obj)) {

        obj.forEach(x => walk(x, timeOffset));

      } else {

        Object.values(obj).forEach(x => walk(x, timeOffset));

      }

    }



    function processItem(item, timeOffset) {

      if (item.liveChatTextMessageRenderer) {

        const r = item.liveChatTextMessageRenderer;

        const id = r.id || `msg_${messages.length + 1}`;

        if (seenIds.has(id)) return;

        seenIds.add(id);



        const author = extractText(r.authorName) || 'Viewer';

        const msg = extractText(r.message);

        const t = extractText(r.timestampText) || timeOffset;

        const badges = extractBadges(r.authorBadges);



        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;

        uniqueChatters.add(author);



        messages.push({

          idx: messages.length + 1,

          id, time: t, author,

          author_id: r.authorExternalChannelId || '',

          badges,

          event_type: 'CHAT',

          badge_label: badges[0] || '',

          amount: 0, currency: '', details: '',

          message: msg, stream_id: vid

        });

      } else if (item.liveChatPaidMessageRenderer) {

        const r = item.liveChatPaidMessageRenderer;

        const id = r.id || `sc_${messages.length + 1}`;

        if (seenIds.has(id)) return;

        seenIds.add(id);



        const author = extractText(r.authorName) || 'Super Chatter';

        const amt = extractText(r.purchaseAmountText);

        const msg = extractText(r.message);

        const t = extractText(r.timestampText) || timeOffset;

        const badges = extractBadges(r.authorBadges);



        scCount++;

        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;

        uniqueChatters.add(author);



        messages.push({

          idx: messages.length + 1,

          id, time: t, author,

          author_id: r.authorExternalChannelId || '',

          badges,

          event_type: 'SUPERCHAT',

          badge_label: `Super Chat ${amt}`,

          amount: amt, currency: '', details: amt,

          message: msg || '[Super Chat]', stream_id: vid

        });

      } else if (item.liveChatPaidStickerRenderer) {

        const r = item.liveChatPaidStickerRenderer;

        const id = r.id || `st_${messages.length + 1}`;

        if (seenIds.has(id)) return;

        seenIds.add(id);



        const author = extractText(r.authorName) || 'Super Chatter';

        const amt = extractText(r.purchaseAmountText);

        const t = extractText(r.timestampText) || timeOffset;

        const badges = extractBadges(r.authorBadges);



        scCount++;

        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;

        uniqueChatters.add(author);



        messages.push({

          idx: messages.length + 1,

          id, time: t, author,

          author_id: r.authorExternalChannelId || '',

          badges,

          event_type: 'STICKER',

          badge_label: `Super Sticker ${amt}`,

          amount: amt, currency: '', details: amt,

          message: '[Super Sticker]', stream_id: vid

        });

      } else if (item.liveChatMembershipItemRenderer) {

        const r = item.liveChatMembershipItemRenderer;

        const id = r.id || `mem_${messages.length + 1}`;

        if (seenIds.has(id)) return;

        seenIds.add(id);



        const author = extractText(r.authorName) || 'Member';

        const sub = extractText(r.headerSubtext);

        const pri = extractText(r.headerPrimaryText);

        const msg = extractText(r.message);

        const t = extractText(r.timestampText) || timeOffset;

        const badges = extractBadges(r.authorBadges);

        const tier = sub || pri || 'Member';



        memCount++;

        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;

        uniqueChatters.add(author);



        messages.push({

          idx: messages.length + 1,

          id, time: t, author,

          author_id: r.authorExternalChannelId || '',

          badges,

          event_type: 'MEMBERSHIP',

          badge_label: `Member: ${tier}`,

          amount: 0, currency: '', details: tier,

          message: msg || `Joined / Renewed (${tier})`, stream_id: vid

        });

      } else if (item.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer) {

        const r = item.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer;

        const id = r.id || `gift_${messages.length + 1}`;

        if (seenIds.has(id)) return;

        seenIds.add(id);



        const header = (r.header && r.header.liveChatSponsorshipsHeaderRenderer) || {};

        const author = extractText(header.authorName) || 'Gifter';

        const pri = extractText(header.primaryText);



        memCount++;

        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;

        uniqueChatters.add(author);



        messages.push({

          idx: messages.length + 1,

          id, time: timeOffset, author,

          author_id: r.authorExternalChannelId || '',

          badges: ['GIFT_SPONSOR'],

          event_type: 'GIFT',

          badge_label: '🎁 Gift Memberships',

          amount: 0, currency: '', details: pri,

          message: pri, stream_id: vid

        });

      } else if (item.giftMessageViewModel) {

        const r = item.giftMessageViewModel;

        const text = extractText(r.text);

        let author = extractText(r.authorName);
        if (!author && r.giftImageA11yLabel && String(r.giftImageA11yLabel).includes(' sent a gift')) {
          author = String(r.giftImageA11yLabel).split(' sent a gift')[0].trim();
        }
        author = author || 'Gift Supporter';

        const id = r.id || `jewel_${author}_${timeOffset}_${messages.length + 1}`;
        if (seenIds.has(id)) return;
        seenIds.add(id);

        const matchLegacy = text.match(/comboed x(\d+) (.+?) for (\d+) Jewels/);
        const jAmt = matchLegacy ? parseInt(matchLegacy[3], 10) : 0;

        jewelCount++;
        userMsgCounts[author] = (userMsgCounts[author] || 0) + 1;
        uniqueChatters.add(author);

        messages.push({

          idx: messages.length + 1,

          id,

          time: timeOffset, author,

          author_id: '',

          badges: ['JEWELS'],

          event_type: 'JEWELS',

          badge_label: jAmt > 0 ? `💎 ${jAmt} Jewels` : `💎 ${text || 'YouTube Jewels'}`,

          amount: jAmt, currency: jAmt > 0 ? 'JEWELS' : '', details: text,

          message: text, stream_id: vid

        });

      }

    }



    lines.forEach(line => {

      if (!line || !line.trim()) return;

      try {

        const parsed = JSON.parse(line);

        walk(parsed);

      } catch (e) { }

    });



    const topChatters = Object.entries(userMsgCounts)

      .map(([author, count]) => ({ author, count }))

      .sort((a, b) => b.count - a.count)

      .slice(0, 25);



    return {

      stream_id: vid,

      total_messages: messages.length,

      unique_chatters: uniqueChatters.size,

      superchats_count: scCount,

      memberships_count: memCount,

      jewels_count: jewelCount,

      events_count: scCount + memCount + jewelCount,

      top_chatters: topChatters,

      messages

    };

  }



  // ─────────────────────────────────────────────

  // 11. DEMO SAMPLE CHAT GENERATOR

  // ─────────────────────────────────────────────

  function generateSampleLiveChatData() {

    const rawSample = [

      { time: '00:01:10', author: 'Stream Host', badges: ['OWNER'], event: 'CHAT', text: 'Welcome everyone to today’s BGMI Finals stream! Drop a like!' },

      { time: '00:01:25', author: 'GamerRohit_99', badges: ['MODERATOR'], event: 'CHAT', text: 'Please maintain chat decorum guys, no spamming or links!' },

      { time: '00:02:14', author: 'Rahul Sharma', badges: ['MEMBER'], event: 'CHAT', text: 'Bro big fan, match 1 clutch was insane! 🔥' },

      { time: '00:03:00', author: 'ViperGaming', badges: [], event: 'SUPERCHAT', amount: '₹100.00', text: 'Chai paani for the stream! Keep grinding brother!' },

      { time: '00:04:15', author: 'Pooja Verma', badges: [], event: 'MEMBERSHIP', details: 'VIP Club', text: 'Joined VIP Club membership! Excited for the tournament!' },

      { time: '00:05:30', author: 'ProClutcher_IND', badges: [], event: 'CHAT', text: 'Sens setup video kab aayegi bro?' },

      { time: '00:06:45', author: 'Aryan OP', badges: [], event: 'SUPERCHAT', amount: '₹500.00', text: 'Bhai shoutout de do please, birthday today!' },

      { time: '00:07:20', author: 'Stream Host', badges: ['OWNER'], event: 'CHAT', text: 'Happy Birthday Aryan bhai! God bless you!' },

      { time: '00:08:10', author: 'MortalFanClub', badges: ['VERIFIED'], event: 'CHAT', text: 'Good luck host, kill count 20 cross karo aaj!' },

      { time: '00:09:50', author: 'Simran Kaur', badges: ['MEMBER'], event: 'JEWELS', details: '100 Jewels', text: 'Sent 100 YouTube Jewels gift!' },

      { time: '00:11:30', author: 'GamerRohit_99', badges: ['MODERATOR'], event: 'CHAT', text: 'Use code STREAM in store guys for discounts!' },

      { time: '00:13:05', author: 'Soham Esports', badges: [], event: 'SUPERCHAT', amount: '₹2,000.00', text: 'For the next chicken dinner! Best team in finals!' },

      { time: '00:14:40', author: 'Karan Mehra', badges: [], event: 'GIFT', details: '5 Memberships', text: 'Gifted 5 VIP Club Memberships to community!' },

      { time: '00:16:15', author: 'Aman Deep', badges: [], event: 'CHAT', text: 'OP gameplay! Zone shift favours your drop!' },

      { time: '00:18:22', author: 'Neha Gupta', badges: ['MEMBER'], event: 'CHAT', text: 'Nice spray transfer through the smoke!' },

      { time: '00:20:00', author: 'SpeedyKing', badges: [], event: 'SUPERCHAT', amount: '₹40.00', text: 'OP bolte public!' },

      { time: '00:22:45', author: 'Rohan Joshi', badges: [], event: 'CHAT', text: 'Watch the flank from left ridge!' },

      { time: '00:25:30', author: 'TechieGamer', badges: ['MODERATOR'], event: 'CHAT', text: 'Top 3 alive! Let us get that chicken dinner!' },

      { time: '00:27:10', author: 'Aditya Raj', badges: [], event: 'SUPERCHAT', amount: '₹1,000.00', text: 'WHAT A GRENADE! That was legendary!' },

      { time: '00:29:40', author: 'Stream Host', badges: ['OWNER'], event: 'CHAT', text: 'GGs in the chat! Thank you everyone for 15k live!' }

    ];



    const messages = rawSample.map((m, idx) => ({

      idx: idx + 1,

      id: `sample_${idx + 1}`,

      time: m.time,

      author: m.author,

      author_id: `auth_${idx + 1}`,

      badges: m.badges,

      event_type: m.event,

      badge_label: m.amount || m.details || (m.badges[0] || 'Chat'),

      amount: m.amount || 0,

      currency: m.amount ? 'INR' : '',

      details: m.details || m.amount || '',

      message: m.text,

      stream_id: 'xwh2fzKm7Kk'

    }));



    return {

      stream_id: 'xwh2fzKm7Kk',

      title: 'BGMI Finals Live Stream',

      total_messages: messages.length,

      unique_chatters: 16,

      superchats_count: 5,

      memberships_count: 2,

      jewels_count: 1,

      events_count: 8,

      top_chatters: [

        { author: 'Stream Host', count: 3 },

        { author: 'GamerRohit_99', count: 3 },

        { author: 'Rahul Sharma', count: 1 }

      ],

      messages

    };

  }



  // ─────────────────────────────────────────────

  // 12. GENERAL HELPERS

  // ─────────────────────────────────────────────

  function escapeHtml(str) {

    if (!str) return '';

    return String(str)

      .replace(/&/g, '&amp;')

      .replace(/</g, '&lt;')

      .replace(/>/g, '&gt;')

      .replace(/"/g, '&quot;')

      .replace(/'/g, '&#039;');

  }



  function parseTimestampToSeconds(tStr) {

    if (!tStr) return null;

    let clean = String(tStr).trim();

    if (!clean) return null;

    const isNeg = clean.startsWith('-');

    if (isNeg) clean = clean.slice(1).trim();

    const parts = clean.split(':').map(p => parseInt(p, 10));

    if (parts.some(isNaN)) return null;

    let secs = null;

    if (parts.length === 2) secs = parts[0] * 60 + parts[1];

    else if (parts.length === 3) secs = parts[0] * 3600 + parts[1] * 60 + parts[2];

    if (secs === null) return null;

    return isNeg ? -secs : secs;

  }



  function extractNumericAmount(amtStr) {

    if (!amtStr) return 0;

    if (typeof amtStr === 'number') return amtStr;

    const m = String(amtStr).replace(/,/g, '').match(/[\d]+(?:\.[\d]+)?/);

    return m ? parseFloat(m[0]) : 0;

  }



  // ─────────────────────────────────────────────


  // ──────────────────────────────────────────
  // CHAT STREAM AUDIT BREAKDOWN ENGINE (Interactive Category Inspector)
  // ──────────────────────────────────────────
  let chatStreamAuditList = [];
  let currentChatAuditFilter = 'all';
  let isChatAuditTableExpanded = true;

  function initChatStreamAuditSystem(streamObjects, totalCount) {
    chatStreamAuditList = [];
    currentChatAuditFilter = 'all';
    isChatAuditTableExpanded = true;
    const auditBox = document.getElementById('chatStreamAuditBox');
    if (auditBox) auditBox.style.display = totalCount > 1 ? 'block' : 'none';

    if (Array.isArray(streamObjects) && streamObjects.length > 0) {
      chatStreamAuditList = streamObjects.map((s, idx) => ({
        idx: idx + 1,
        vid: s.id || extractVideoId(s.url || '') || `stream_${idx+1}`,
        url: s.url || `https://www.youtube.com/watch?v=${s.id}`,
        title: s.title || `Live Stream [${s.id || idx + 1}]`,
        date: s.date || '',
        status: s.is_members_only ? 'members_only' : (s.is_private ? 'private' : 'pending'),
        reason: s.is_members_only ? 'Channel Membership Required' : (s.is_private ? 'Private Stream' : 'Waiting in extraction queue...'),
        info: ''
      }));
    }
    renderChatStreamAuditTable();
  }

  function recordChatStreamAuditItem(item) {
    const existingIdx = chatStreamAuditList.findIndex(x => x.vid === item.vid || x.url === item.url);
    if (existingIdx !== -1) {
      chatStreamAuditList[existingIdx] = { ...chatStreamAuditList[existingIdx], ...item };
    } else {
      chatStreamAuditList.push({
        idx: chatStreamAuditList.length + 1,
        ...item
      });
    }
    renderChatStreamAuditTable();
  }

  function renderChatStreamAuditTable() {
    const tbody = document.getElementById('chatStreamAuditTbody');
    if (!tbody) return;

    const total = chatStreamAuditList.length;
    const processed = chatStreamAuditList.filter(x => x.status === 'processed').length;
    const members = chatStreamAuditList.filter(x => x.status === 'members_only' || x.status === 'private').length;
    const nochat = chatStreamAuditList.filter(x => x.status === 'no_chat').length;
    const failed = chatStreamAuditList.filter(x => x.status === 'failed').length;
    const checkedCount = processed + members + nochat + failed;

    const setTxt = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    setTxt('chatPillCountAll', checkedCount > 0 ? checkedCount : total);
    setTxt('chatPillCountProcessed', processed);
    setTxt('chatPillCountMembers', members);
    setTxt('chatPillCountNoChat', nochat);
    setTxt('chatPillCountFailed', failed);
    setTxt('chatAuditCheckedBadge', `${checkedCount} of ${total} Checked`);

    // Sync metric chips with audit counts
    const setChip = (elemKey, fallbackId, val) => {
      const e = (typeof el !== 'undefined' && el && el[elemKey]) ? el[elemKey] : document.getElementById(fallbackId);
      if (e) e.textContent = val;
    };
    setChip('countChatTotalStreams', 'countChatTotalStreams', total);
    setChip('countChatProcessed', 'countChatProcessed', processed);
    setChip('countChatFailed', 'countChatFailed', failed);
    setChip('countChatNoChat', 'countChatNoChat', nochat);
    setChip('countChatMembersOnly', 'countChatMembersOnly', members);

    const filtered = chatStreamAuditList.filter(x => {
      if (x.status === 'pending' && checkedCount > 0 && currentChatAuditFilter !== 'all') return false;
      if (currentChatAuditFilter === 'all') return x.status !== 'pending' || checkedCount === 0;
      if (currentChatAuditFilter === 'processed') return x.status === 'processed';
      if (currentChatAuditFilter === 'members_only') return x.status === 'members_only' || x.status === 'private';
      if (currentChatAuditFilter === 'no_chat') return x.status === 'no_chat';
      if (currentChatAuditFilter === 'failed') return x.status === 'failed';
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 24px;">No streams found in "${currentChatAuditFilter.replace('_', ' ').toUpperCase()}" category.</td></tr>`;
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

  function setupChatAuditFilterListeners() {
    document.querySelectorAll('#chatStreamMetricsGrid .metric-chip.clickable').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#chatStreamMetricsGrid .metric-chip.clickable').forEach(c => c.classList.remove('active-filter'));
        chip.classList.add('active-filter');
        currentChatAuditFilter = chip.dataset.filter || 'all';

        document.querySelectorAll('#chatAuditFilterPills .audit-pill').forEach(p => {
          p.classList.toggle('active', p.dataset.filter === currentChatAuditFilter);
        });

        const wrap = document.getElementById('chatStreamAuditTableWrap');
        const box = document.getElementById('chatStreamAuditBox');
        if (box) box.style.display = 'block';
        if (wrap) wrap.style.display = 'block';
        const label = document.getElementById('chatAuditToggleLabel');
        if (label) label.textContent = 'Hide List';
        isChatAuditTableExpanded = true;

        renderChatStreamAuditTable();
      });
    });

    document.querySelectorAll('#chatAuditFilterPills .audit-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#chatAuditFilterPills .audit-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentChatAuditFilter = pill.dataset.filter || 'all';

        document.querySelectorAll('#chatStreamMetricsGrid .metric-chip.clickable').forEach(c => {
          c.classList.toggle('active-filter', c.dataset.filter === currentChatAuditFilter);
        });

        renderChatStreamAuditTable();
      });
    });

    const toggleBtn = document.getElementById('toggleChatAuditTableBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isChatAuditTableExpanded = !isChatAuditTableExpanded;
        const wrap = document.getElementById('chatStreamAuditTableWrap');
        const label = document.getElementById('chatAuditToggleLabel');
        if (wrap) wrap.style.display = isChatAuditTableExpanded ? 'block' : 'none';
        if (label) label.textContent = isChatAuditTableExpanded ? 'Hide List' : 'Show List';
      });
    }
  }

  // INITIALIZE ON DOM READY

  // ─────────────────────────────────────────────

  document.addEventListener('DOMContentLoaded', () => {

    initMobileScrollHints();
    setupChatAuditFilterListeners();

    initTheme();

    initCurrency();

    initModeTabs();

    initChatViewer();

    initFilterAndExports();



    if (el.pauseChatBatchBtn) {

      el.pauseChatBatchBtn.addEventListener('click', () => {

        activeChatPauseRequested = true;

        updateChatLiveCreditBar(true, 'Finishing current stream safely before pausing...');

      });

    }



    if (el.commentsLimitSelect) {

      el.commentsLimitSelect.addEventListener('change', () => updateCommentsCostPreview());

    }

    updateSingleChatCostPreview();

    updateCommentsCostPreview();



    window.addEventListener('tubemetrix:auth-updated', (e) => {

      updateMultiChatQueueUI();

      updateSingleChatCostPreview();

      updateCommentsCostPreview();

      if (isChatExtractionRunning) {

        updateChatLiveCreditBar(true);

        return;

      }

      const prevUid = e?.detail?.prevUserId || null;
      const nextUid = e?.detail?.user?.id || null;
      const switchedOrSignedOut = (prevUid && prevUid !== nextUid);

      if (switchedOrSignedOut) {
        chatCheckpointEpoch++;
        currentChatCheckpoint = null;
        state.liveChatData = null;
        state.commentsData = null;
        if (el.resultsChatSection) el.resultsChatSection.style.display = 'none';
        if (el.resultsCommentsSection) el.resultsCommentsSection.style.display = 'none';
        renderChatCloudBadge('chats', 'idle');
        renderChatCloudBadge('comments', 'idle');
      }

      if (!currentChatCheckpoint || (!e?.detail?.user && !currentChatCheckpoint?.allowGuest) || switchedOrSignedOut) {

        if (window.TubeMetrixAuth?.whenReady) {

          restoreSavedChatCheckpoint();

        }

      }

      renderChatLimitAndResumeBanners();

    });



    if (window.TubeMetrixAuth?.whenReady) {

      window.TubeMetrixAuth.whenReady().then(() => {

        restoreSavedChatCheckpoint();

        updateMultiChatQueueUI();

        updateSingleChatCostPreview();

        updateCommentsCostPreview();

      });

    } else {

      setTimeout(() => restoreSavedChatCheckpoint(), 500);

    }

  });



})();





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

  try {
    if (!sessionStorage.getItem('tm_api_warm')) {
      sessionStorage.setItem('tm_api_warm', '1');
      setTimeout(() => { fetch(`${API_BASE}/health`, { method: 'GET' }).catch(() => {}); }, 1200);
    }
  } catch (_) {}

}
