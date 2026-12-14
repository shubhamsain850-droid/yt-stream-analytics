/**
 * TubeMetrix — YouTube Video & Shorts Transcript Downloader (Option 1 Word-Pool Model)
 * Weekly Free Quota: 15,000 Transcript Words / Week (Google Sign-In required).
 * Prepaid Credits: 1 Credit = 15,000 Transcript Words (never expire, billed post-fetch on exact word count).
 * Supports Plain TXT, Timestamped TXT, SRT, VTT, Excel (.xlsx), CSV (UTF-8 BOM) & JSON.
 */
(() => {
  'use strict';

  const API_BASE = 'https://tubemetrix-ap.onrender.com/api/youtube';
  const WORDS_PER_CREDIT = 15000;
  const FREE_WORDS_WEEKLY = 15000;

  const state = {
    theme: localStorage.getItem('TubeMetrix_theme') || localStorage.getItem('theme') || 'dark',
    transcriptData: null,
    viewMode: 'timestamps', // 'timestamps' | 'paragraph'
    searchQuery: '',
    isLoading: false,
  };

  const el = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIcon: document.getElementById('themeIcon'),
    themeText: document.getElementById('themeText'),

    urlInput: document.getElementById('transcriptUrlInput'),
    pasteBtn: document.getElementById('pasteTranscriptBtn'),
    sampleBtn: document.getElementById('sampleTranscriptBtn'),
    fetchBtn: document.getElementById('startTranscriptBtn'),
    langSelect: document.getElementById('transcriptLangSelect'),
    langWrap: document.getElementById('transcriptLangWrap'),

    quotaBanner: document.getElementById('transcriptQuotaBanner'),
    unlockBanner: document.getElementById('trUnlockBanner'),

    statusCard: document.getElementById('transcriptStatusCard'),
    statusText: document.getElementById('transcriptStatusText'),
    errorCard: document.getElementById('transcriptErrorCard'),
    errorText: document.getElementById('transcriptErrorText'),

    resultsSection: document.getElementById('transcriptResultsSection'),
    thumbImg: document.getElementById('trVideoThumb'),
    videoTitle: document.getElementById('trVideoTitle'),
    videoMeta: document.getElementById('trVideoMeta'),
    statLines: document.getElementById('trStatLines'),
    statWords: document.getElementById('trStatWords'),
    statReadTime: document.getElementById('trStatReadTime'),
    statTrackType: document.getElementById('trStatTrackType'),

    searchInput: document.getElementById('transcriptSearchInput'),
    matchCounter: document.getElementById('trMatchCounter'),
    modeTimestampsBtn: document.getElementById('trViewTimestampsBtn'),
    modeParagraphBtn: document.getElementById('trViewParagraphBtn'),
    bodyContainer: document.getElementById('trBodyContainer'),

    copyPlainBtn: document.getElementById('trCopyPlainBtn'),
    copyTimestampsBtn: document.getElementById('trCopyTimestampsBtn'),
    dlTxtPlainBtn: document.getElementById('trDlTxtPlainBtn'),
    dlTxtTimeBtn: document.getElementById('trDlTxtTimeBtn'),
    dlSrtBtn: document.getElementById('trDlSrtBtn'),
    dlVttBtn: document.getElementById('trDlVttBtn'),
    dlXlsxBtn: document.getElementById('trDlXlsxBtn'),
    dlCsvBtn: document.getElementById('trDlCsvBtn'),
    dlJsonBtn: document.getElementById('trDlJsonBtn'),

    aiSummaryBtn: document.getElementById('trAiSummaryBtn'),
    aiTakeawaysBtn: document.getElementById('trAiTakeawaysBtn'),
    aiBlogBtn: document.getElementById('trAiBlogBtn'),
  };

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem('TubeMetrix_theme', state.theme);
      localStorage.setItem('theme', state.theme);
    } catch { }
    if (el.themeIcon) el.themeIcon.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    if (el.themeText) el.themeText.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    if (!s) return '--:--';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
      : `${m}:${String(rem).padStart(2, '0')}`;
  }

  function formatSubtitleTime(ms, sep = ',') {
    const total = Math.max(0, Math.floor(Number(ms || 0)));
    const h = Math.floor(total / 3600000);
    const m = Math.floor((total % 3600000) / 60000);
    const s = Math.floor((total % 60000) / 1000);
    const remMs = total % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(remMs).padStart(3, '0')}`;
  }

  function extractVideoId(input) {
    const raw = String(input || '').trim();
    const m = raw.match(/(?:v=|\/|be\/|shorts\/|live\/)([0-9A-Za-z_-]{11})/);
    if (m) return m[1];
    if (/^[0-9A-Za-z_-]{11}$/.test(raw)) return raw;
    return '';
  }

  function safeFileSlug(title, videoId) {
    const clean = String(title || videoId || 'transcript')
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 56);
    return clean || videoId || 'transcript';
  }

  function renderQuotaBanner() {
    if (!el.quotaBanner) return;
    const auth = window.TubeMetrixAuth;
    if (!auth) return;

    if (!auth.isLoggedIn?.()) {
      el.quotaBanner.innerHTML = `
        <span>🔒 <strong>Google Sign-In Required:</strong> Sign in free for <strong>${FREE_WORDS_WEEKLY.toLocaleString()} Free Transcript Words / Week</strong> (all 7 export formats • exact word count deducted). Then <strong>1 Credit = ${WORDS_PER_CREDIT.toLocaleString()} Words</strong>.</span>
        <button type="button" class="tr-quota-cta" id="trSignInBannerBtn">Sign In Free (15k Words/Wk) →</button>
      `;
      document.getElementById('trSignInBannerBtn')?.addEventListener('click', () => {
        auth.openAuthModal?.(`Sign in with Google for ${FREE_WORDS_WEEKLY.toLocaleString()} free transcript words per week!`);
      });
      return;
    }

    const freeWords = auth.getFreeTranscriptWordsRemaining ? auth.getFreeTranscriptWordsRemaining() : FREE_WORDS_WEEKLY;
    const cr = auth.getCreditsBalance ? auth.getCreditsBalance() : 0;

    if (freeWords > 0) {
      el.quotaBanner.innerHTML = `
        <span>✅ <strong>Free Pool Active:</strong> <strong>${freeWords.toLocaleString()} / ${FREE_WORDS_WEEKLY.toLocaleString()}</strong> words left this week &bull; 💎 <strong>${cr} CR</strong> available (1 CR = ${WORDS_PER_CREDIT.toLocaleString()} words)</span>
        <button type="button" class="tr-quota-cta secondary" id="trBuyCrBannerBtn">Buy Credits (From ₹49 / $2.99)</button>
      `;
    } else if (cr > 0) {
      el.quotaBanner.innerHTML = `
        <span>💎 <strong>Credits Mode Ready:</strong> Weekly free pool used &bull; <strong>${cr} CR Available</strong> (up to ${(cr * WORDS_PER_CREDIT).toLocaleString()} transcript words • 0 CR on failed runs)</span>
        <button type="button" class="tr-quota-cta secondary" id="trBuyCrBannerBtn">Top Up Credits</button>
      `;
    } else {
      el.quotaBanner.innerHTML = `
        <span>🎟️ <strong>Weekly ${FREE_WORDS_WEEKLY.toLocaleString()} Free Words Used (Resets Monday).</strong> Buy never-expiring credits from ₹49 / $2.99 (<strong>1 CR = ${WORDS_PER_CREDIT.toLocaleString()} words</strong>).</span>
        <button type="button" class="tr-quota-cta" id="trBuyCrBannerBtn">Buy Credits →</button>
      `;
    }

    document.getElementById('trBuyCrBannerBtn')?.addEventListener('click', () => {
      auth.openCreditsModal?.(`1 Credit = ${WORDS_PER_CREDIT.toLocaleString()} Transcript Words (never expire). Packs start at ₹49 / $2.99.`);
    });
  }

  function renderUnlockBanner(data) {
    if (!el.unlockBanner) return;
    if (!data || !data.has_more || !data.locked_words) {
      el.unlockBanner.style.display = 'none';
      el.unlockBanner.innerHTML = '';
      return;
    }

    const totalAvail = Number(data.total_words_available || (data.word_count + data.locked_words));
    const neededCr = Math.max(1, Math.ceil(totalAvail / WORDS_PER_CREDIT));
    const bal = window.TubeMetrixAuth?.getCreditsBalance?.() ?? 0;

    el.unlockBanner.style.display = 'flex';
    el.unlockBanner.innerHTML = `
      <div>
        <strong>🔒 Partial Transcript Unlocked (${Number(data.word_count || 0).toLocaleString()} of ${totalAvail.toLocaleString()} words)</strong>
        <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:2px;">
          Your weekly free allowance ended at ${Number(data.word_count || 0).toLocaleString()} words. Unlock all ${totalAvail.toLocaleString()} words (${Number(data.locked_words || 0).toLocaleString()} locked) for <strong>${neededCr} Credit${neededCr > 1 ? 's' : ''}</strong> (Balance: ${bal} CR).
        </div>
      </div>
      <button type="button" class="tr-quota-cta" id="trUnlockFullBtn">🔓 Unlock Full Transcript (${neededCr} CR) →</button>
    `;

    document.getElementById('trUnlockFullBtn')?.addEventListener('click', () => {
      runExtraction(data.selected_track_key || '', { forceCredits: true });
    });
  }

  async function callTranscriptApi(payload, retryCount = 1) {
    const getHdrs = async (forceRefresh = false) => {
      if (forceRefresh && window.TubeMetrixAuth?.authorizeRun) {
        await window.TubeMetrixAuth.authorizeRun(1, { mode: 'transcript', credits: 1, checkOnly: true, silent: true });
      }
      return window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('extract')
        : { 'Content-Type': 'application/json' };
    };

    let resp = await fetch(`${API_BASE}/fetch-transcript`, {
      method: 'POST',
      headers: await getHdrs(false),
      body: JSON.stringify(payload),
    });
    if (resp.status === 401 && retryCount > 0) {
      resp = await fetch(`${API_BASE}/fetch-transcript`, {
        method: 'POST',
        headers: await getHdrs(true),
        body: JSON.stringify(payload),
      });
    }
    if (!resp.ok && retryCount > 0 && resp.status >= 500) {
      await new Promise((r) => setTimeout(r, 900));
      return callTranscriptApi(payload, retryCount - 1);
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok && !data.error) {
      throw new Error(data.detail || `Server error (${resp.status}).`);
    }
    return data;
  }

  function showLoading(msg) {
    if (el.errorCard) el.errorCard.style.display = 'none';
    if (el.statusCard) el.statusCard.style.display = 'flex';
    if (el.statusText) el.statusText.textContent = msg || 'Extracting YouTube captions & transcript...';
  }

  function hideLoading() {
    if (el.statusCard) el.statusCard.style.display = 'none';
  }

  function showError(msg) {
    hideLoading();
    if (el.errorCard) el.errorCard.style.display = 'flex';
    if (el.errorText) el.errorText.textContent = msg || 'Could not extract transcript.';
  }

  function buildParagraphs(segments) {
    const list = Array.isArray(segments) ? segments : [];
    if (!list.length) return [];
    const paras = [];
    let current = [];
    for (let i = 0; i < list.length; i++) {
      const seg = list[i];
      current.push(seg);
      const next = list[i + 1];
      const gapMs = next ? (next.start_ms - seg.end_ms) : 0;
      const endsSentence = /[.!?।]\s*$/.test(seg.text || '');
      if (current.length >= 7 || gapMs > 2200 || (endsSentence && current.length >= 4) || !next) {
        paras.push({
          start_sec: Math.floor(current[0].start_sec || 0),
          timestamp: current[0].timestamp || '0:00',
          text: current.map((x) => x.text).join(' ').replace(/\s+/g, ' ').trim(),
        });
        current = [];
      }
    }
    return paras;
  }

  function getFilteredSegments() {
    const all = state.transcriptData?.segments || [];
    const q = (state.searchQuery || '').trim().toLowerCase();
    if (!q) return all;
    return all.filter((s) => (s.text || '').toLowerCase().includes(q) || (s.timestamp || '').toLowerCase().includes(q));
  }

  function highlightMatch(text, query) {
    const safe = escapeHtml(text);
    const q = String(query || '').trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${escapedQ})`, 'ig');
    return safe.replace(re, '<mark class="tr-highlight">$1</mark>');
  }

  function renderTranscriptBody() {
    if (!state.transcriptData || !el.bodyContainer) return;
    const all = state.transcriptData.segments || [];
    const filtered = getFilteredSegments();
    const q = (state.searchQuery || '').trim();

    if (el.matchCounter) {
      el.matchCounter.textContent = q
        ? `${filtered.length} matching of ${all.length} lines`
        : `${all.length} caption lines`;
    }

    if (!filtered.length) {
      el.bodyContainer.innerHTML = `<div class="tr-empty-state">No transcript lines matched "<strong>${escapeHtml(q)}</strong>".</div>`;
      return;
    }

    const vid = state.transcriptData.video_id;

    if (state.viewMode === 'paragraph') {
      const paras = buildParagraphs(filtered);
      el.bodyContainer.innerHTML = `<div class="tr-paragraph-flow">${paras.map((p) => `
        <div class="tr-para-block">
          <a href="https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&t=${p.start_sec}s" target="_blank" rel="noopener noreferrer" class="tr-time-chip" title="Jump to ${escapeHtml(p.timestamp)} on YouTube">${escapeHtml(p.timestamp)}</a>
          <p>${highlightMatch(p.text, q)}</p>
        </div>
      `).join('')}</div>`;
      return;
    }

    el.bodyContainer.innerHTML = `<div class="tr-lines-list">${filtered.map((s) => `
      <div class="tr-line-row">
        <a href="https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&t=${Math.floor(s.start_sec || 0)}s" target="_blank" rel="noopener noreferrer" class="tr-time-chip" title="Open video at ${escapeHtml(s.timestamp)}">${escapeHtml(s.timestamp)}</a>
        <div class="tr-line-text">${highlightMatch(s.text, q)}</div>
      </div>
    `).join('')}</div>`;
  }

  function renderLanguageSelect(data) {
    if (!el.langSelect || !el.langWrap) return;
    const tracks = Array.isArray(data.available_tracks) ? data.available_tracks : [];
    if (!tracks.length) {
      el.langWrap.style.display = 'none';
      return;
    }
    el.langWrap.style.display = 'flex';
    el.langSelect.innerHTML = tracks.map((t) => {
      const badge = t.is_auto_generated ? ' (Auto-Generated)' : ' (Manual)';
      const sel = t.key === data.selected_track_key ? 'selected' : '';
      return `<option value="${escapeHtml(t.key)}" ${sel}>${escapeHtml(t.name)}${badge}</option>`;
    }).join('');
  }

  function renderResults(data) {
    state.transcriptData = data;
    if (el.errorCard) el.errorCard.style.display = 'none';
    if (el.resultsSection) el.resultsSection.style.display = 'block';

    if (el.thumbImg) {
      el.thumbImg.src = data.thumbnail || `https://i.ytimg.com/vi/${data.video_id}/hqdefault.jpg`;
      el.thumbImg.alt = data.title || 'YouTube Video Thumbnail';
    }
    if (el.videoTitle) el.videoTitle.textContent = data.title || `Video [${data.video_id}]`;
    if (el.videoMeta) {
      const trackBadge = data.is_auto_generated ? 'Auto-Generated Captions' : 'Creator / Manual Captions';
      el.videoMeta.textContent = `${data.channel || 'YouTube'} • ${formatDuration(data.duration_sec)} • ${data.selected_language_name || data.selected_language} (${trackBadge})`;
    }
    if (el.statLines) el.statLines.textContent = Number(data.total_segments || 0).toLocaleString();
    if (el.statWords) el.statWords.textContent = Number(data.word_count || 0).toLocaleString();
    if (el.statReadTime) {
      const mins = Math.max(1, Math.round(Number(data.word_count || 0) / 200));
      el.statReadTime.textContent = `~${mins} min`;
    }
    if (el.statTrackType) {
      el.statTrackType.textContent = data.is_auto_generated ? 'Auto (ASR)' : 'Manual CC';
    }

    renderLanguageSelect(data);
    renderUnlockBanner(data);
    renderTranscriptBody();
    renderQuotaBanner();
    if (el.resultsSection) {
      el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ── Format Builders ──────────────────────────────────────────────────────────
  function getPlainTextContent() {
    if (!state.transcriptData) return '';
    const paras = buildParagraphs(getFilteredSegments());
    return paras.map((p) => p.text).join('\n\n');
  }

  function getTimestampedTextContent() {
    if (!state.transcriptData) return '';
    const d = state.transcriptData;
    const header = [
      `Title: ${d.title || ''}`,
      `Channel: ${d.channel || ''}`,
      `Video URL: https://www.youtube.com/watch?v=${d.video_id}`,
      `Language: ${d.selected_language_name || d.selected_language} (${d.is_auto_generated ? 'Auto-Generated' : 'Manual'})`,
      `Exported by: TubeMetrix.net (15,000 Words/Wk Free • 1 CR = 15,000 Words)`,
      '================================================================================',
      '',
    ];
    const lines = getFilteredSegments().map((s) => `[${s.timestamp}] ${s.text}`);
    return header.concat(lines).join('\n');
  }

  function getSrtContent() {
    return getFilteredSegments().map((s, i) => (
      `${i + 1}\n${formatSubtitleTime(s.start_ms, ',')} --> ${formatSubtitleTime(s.end_ms, ',')}\n${s.text}\n`
    )).join('\n');
  }

  function getVttContent() {
    const cues = getFilteredSegments().map((s) => (
      `${formatSubtitleTime(s.start_ms, '.')} --> ${formatSubtitleTime(s.end_ms, '.')}\n${s.text}\n`
    )).join('\n');
    return `WEBVTT\nKind: captions\nLanguage: ${state.transcriptData?.selected_language || 'en'}\n\n${cues}`;
  }

  function getCsvContent() {
    const d = state.transcriptData || {};
    const rows = ['Index,Timestamp,StartSec,EndSec,DurationSec,Text,VideoTitle,VideoID'];
    getFilteredSegments().forEach((s, i) => {
      const startSec = (Number(s.start_ms || 0) / 1000).toFixed(2);
      const endSec = (Number(s.end_ms || 0) / 1000).toFixed(2);
      const durSec = (Number(s.duration_ms || 0) / 1000).toFixed(2);
      rows.push([
        i + 1,
        `"${String(s.timestamp || '').replace(/"/g, '""')}"`,
        startSec,
        endSec,
        durSec,
        `"${String(s.text || '').replace(/"/g, '""')}"`,
        `"${String(d.title || '').replace(/"/g, '""')}"`,
        d.video_id || '',
      ].join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function getJsonContent() {
    const d = state.transcriptData || {};
    const segs = getFilteredSegments();
    return JSON.stringify({
      video_id: d.video_id,
      title: d.title,
      channel: d.channel,
      duration_sec: d.duration_sec,
      language: d.selected_language,
      language_name: d.selected_language_name,
      is_auto_generated: d.is_auto_generated,
      total_segments: segs.length,
      word_count: d.word_count,
      transcript_plain: getPlainTextContent(),
      segments: segs,
    }, null, 2);
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportExcelWorkbook() {
    if (!state.transcriptData) return;
    const d = state.transcriptData;
    const segs = getFilteredSegments();
    const slug = safeFileSlug(d.title, d.video_id);
    if (window.XLSX && window.XLSX.utils) {
      const aoa = [['Index', 'Timestamp', 'StartSec', 'EndSec', 'DurationSec', 'Text', 'VideoTitle', 'VideoID']];
      segs.forEach((s, i) => {
        aoa.push([
          i + 1,
          s.timestamp || '',
          Number((Number(s.start_ms || 0) / 1000).toFixed(2)),
          Number((Number(s.end_ms || 0) / 1000).toFixed(2)),
          Number((Number(s.duration_ms || 0) / 1000).toFixed(2)),
          s.text || '',
          d.title || '',
          d.video_id || '',
        ]);
      });
      const wb = window.XLSX.utils.book_new();
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [{ wch: 7 }, { wch: 11 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 68 }, { wch: 32 }, { wch: 14 }];
      window.XLSX.utils.book_append_sheet(wb, ws, 'Transcript');
      const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      triggerDownload(
        new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `TubeMetrix_Transcript_${slug}.xlsx`
      );
      return;
    }
    const html = `<html><head><meta charset="UTF-8"></head><body><table border="1"><tr><th>Index</th><th>Timestamp</th><th>StartSec</th><th>EndSec</th><th>Text</th></tr>${segs.map((s, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(s.timestamp)}</td><td>${(s.start_ms / 1000).toFixed(2)}</td><td>${(s.end_ms / 1000).toFixed(2)}</td><td>${escapeHtml(s.text)}</td></tr>`).join('')}</table></body></html>`;
    triggerDownload('\uFEFF' + html, `TubeMetrix_Transcript_${slug}.xls`, 'application/vnd.ms-excel;charset=utf-8');
  }

  async function copyWithFeedback(btn, text) {
    if (!text) return;
    const orig = btn.innerHTML;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = '✓ Copied!';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      btn.textContent = '✓ Copied!';
    }
    setTimeout(() => { btn.innerHTML = orig; }, 1600);
  }

  async function runExtraction(overrideLang = '', opts = {}) {
    if (state.isLoading) return;
    const forceCredits = Boolean(opts?.forceCredits);
    const raw = el.urlInput?.value?.trim() || '';
    const vid = extractVideoId(raw);
    if (!vid) {
      showError('Please paste a valid YouTube Video or Shorts URL (or 11-character video ID).');
      el.urlInput?.focus();
      return;
    }

    // 1. Auth & Quota Preflight (checkOnly: true -> 0 deduction before YouTube confirms captions)
    let authReason = 'free';
    if (window.TubeMetrixAuth) {
      if (window.TubeMetrixAuth.whenReady) await window.TubeMetrixAuth.whenReady();
      if (!window.TubeMetrixAuth.isLoggedIn?.()) {
        window.TubeMetrixAuth.openAuthModal?.(
          `Sign in with Google to get ${FREE_WORDS_WEEKLY.toLocaleString()} Free Transcript Words every week (TXT, SRT, VTT, Excel & CSV included).`
        );
        return;
      }
      const ok = await window.TubeMetrixAuth.authorizeRun?.(1, {
        mode: 'transcript',
        credits: 1,
        forceCredits,
        checkOnly: true,
      });
      if (!ok) {
        renderQuotaBanner();
        return;
      }
      authReason = window.TubeMetrixAuth?.getLastRunAuth?.()?.reason || 'free';
    }

    state.isLoading = true;
    if (el.fetchBtn) el.fetchBtn.disabled = true;
    showLoading('Fetching caption tracks & timestamped transcript from YouTube...');

    try {
      const payload = { url: vid };
      if (overrideLang) payload.language = overrideLang;

      const res = await callTranscriptApi(payload);
      if (!res || !res.success || !Array.isArray(res.segments) || !res.segments.length) {
        showError(res?.message || res?.error || 'This video does not expose public captions or subtitles on YouTube (0 words charged).');
        renderQuotaBanner();
        return;
      }

      // 2. Post-Fetch Exact Word Settlement (0 deducted if YouTube failed or returned empty captions)
      const fetchedWords = Math.max(1, Number(res.word_count || 0));
      if (window.TubeMetrixAuth?.authorizeRun) {
        if (authReason === 'free' && !forceCredits) {
          const okDeduct = await window.TubeMetrixAuth.authorizeRun(fetchedWords, {
            mode: 'transcript',
            count: fetchedWords,
            silent: true,
          });
          if (!okDeduct) {
            throw new Error('Could not verify weekly transcript word quota.');
          }
        } else {
          const needCr = Math.max(1, Math.ceil(fetchedWords / WORDS_PER_CREDIT));
          const okCr = await window.TubeMetrixAuth.authorizeRun(fetchedWords, {
            mode: 'transcript',
            count: fetchedWords,
            credits: needCr,
            forceCredits: true,
            silent: true,
          });
          if (!okCr) {
            throw new Error('Could not settle transcript credits.');
          }
        }
      }

      hideLoading();
      renderResults(res);
    } catch (err) {
      showError(err?.message || 'Failed to fetch transcript. Please retry.');
    } finally {
      state.isLoading = false;
      if (el.fetchBtn) el.fetchBtn.disabled = false;
    }
  }

  function wireEvents() {
    if (el.themeToggleBtn) {
      el.themeToggleBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      });
    }

    window.addEventListener('tubemetrix:auth-updated', renderQuotaBanner);

    if (el.pasteBtn) {
      el.pasteBtn.addEventListener('click', async () => {
        try {
          const clip = await navigator.clipboard.readText();
          if (clip && el.urlInput) el.urlInput.value = clip.trim();
        } catch {
          el.urlInput?.focus();
        }
      });
    }

    if (el.sampleBtn) {
      el.sampleBtn.addEventListener('click', () => {
        if (el.urlInput) el.urlInput.value = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
        runExtraction();
      });
    }

    if (el.fetchBtn) {
      el.fetchBtn.addEventListener('click', () => runExtraction());
    }

    if (el.urlInput) {
      el.urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runExtraction();
        }
      });
    }

    if (el.langSelect) {
      el.langSelect.addEventListener('change', () => {
        const chosen = el.langSelect.value;
        if (chosen && state.transcriptData) runExtraction(chosen);
      });
    }

    if (el.searchInput) {
      el.searchInput.addEventListener('input', () => {
        state.searchQuery = el.searchInput.value;
        renderTranscriptBody();
      });
    }

    if (el.modeTimestampsBtn) {
      el.modeTimestampsBtn.addEventListener('click', () => {
        state.viewMode = 'timestamps';
        el.modeTimestampsBtn.classList.add('active');
        el.modeParagraphBtn?.classList.remove('active');
        renderTranscriptBody();
      });
    }

    if (el.modeParagraphBtn) {
      el.modeParagraphBtn.addEventListener('click', () => {
        state.viewMode = 'paragraph';
        el.modeParagraphBtn.classList.add('active');
        el.modeTimestampsBtn?.classList.remove('active');
        renderTranscriptBody();
      });
    }

    el.copyPlainBtn?.addEventListener('click', () => copyWithFeedback(el.copyPlainBtn, getPlainTextContent()));
    el.copyTimestampsBtn?.addEventListener('click', () => copyWithFeedback(el.copyTimestampsBtn, getTimestampedTextContent()));

    el.dlTxtPlainBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getPlainTextContent(), `TubeMetrix_Transcript_${slug}_plain.txt`, 'text/plain;charset=utf-8');
    });

    el.dlTxtTimeBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getTimestampedTextContent(), `TubeMetrix_Transcript_${slug}_timestamps.txt`, 'text/plain;charset=utf-8');
    });

    el.dlSrtBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getSrtContent(), `TubeMetrix_Subtitles_${slug}.srt`, 'application/x-subrip;charset=utf-8');
    });

    el.dlVttBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getVttContent(), `TubeMetrix_Subtitles_${slug}.vtt`, 'text/vtt;charset=utf-8');
    });

    el.dlXlsxBtn?.addEventListener('click', exportExcelWorkbook);

    el.dlCsvBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getCsvContent(), `TubeMetrix_Transcript_${slug}.csv`, 'text/csv;charset=utf-8');
    });

    el.dlJsonBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const slug = safeFileSlug(state.transcriptData.title, state.transcriptData.video_id);
      triggerDownload(getJsonContent(), `TubeMetrix_Transcript_${slug}.json`, 'application/json;charset=utf-8');
    });

    el.aiSummaryBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const prompt = `Summarize this YouTube video ("${state.transcriptData.title}") into:\n1. One-sentence thesis\n2. 5 bullet key takeaways with [MM:SS] timestamps\n3. Actionable steps mentioned\n\nTRANSCRIPT:\n${getTimestampedTextContent()}`;
      copyWithFeedback(el.aiSummaryBtn, prompt);
    });

    el.aiTakeawaysBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const prompt = `Turn this YouTube transcript ("${state.transcriptData.title}") into structured study flashcards & Q&A notes so I can revise in 3 minutes:\n\n${getPlainTextContent()}`;
      copyWithFeedback(el.aiTakeawaysBtn, prompt);
    });

    el.aiBlogBtn?.addEventListener('click', () => {
      if (!state.transcriptData) return;
      const prompt = `Convert this YouTube video transcript ("${state.transcriptData.title}") into a clear SEO article outline with H2 headings, bullet takeaways, and timestamp citations:\n\n${getTimestampedTextContent()}`;
      copyWithFeedback(el.aiBlogBtn, prompt);
    });
  }

  async function init() {
    applyTheme(state.theme);
    wireEvents();
    if (window.TubeMetrixAuth?.whenReady) {
      await window.TubeMetrixAuth.whenReady();
    }
    renderQuotaBanner();
    const params = new URLSearchParams(window.location.search);
    const qUrl = params.get('url') || params.get('v') || '';
    if (qUrl && el.urlInput) {
      el.urlInput.value = qUrl;
      if (window.TubeMetrixAuth?.isLoggedIn?.()) {
        runExtraction();
      }
    }
  }

  init();
})();
