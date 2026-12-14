/**
 * TubeMetrix — YouTube Video & Shorts Transcript & Multi-Subtitle Downloader (Option 1 Word-Pool)
 * Features:
 * - Free multi-track discovery (/transcript-tracks) BEFORE spending words/credits
 * - Select single or multiple language tracks + preferred download format (TXT, SRT, VTT, XLSX, CSV, JSON)
 * - Auto-downloads chosen format when specified + interactive multi-track in-browser reader
 * - Google Sign-In required for 15,000 free words/week • Prepaid Credits: 1 Credit = 15,000 words
 */
(() => {
  'use strict';

  const API_BASE = 'https://tubemetrix-ap.onrender.com/api/youtube';
  const WORDS_PER_CREDIT = 15000;
  const FREE_WORDS_WEEKLY = 15000;

  const FORMAT_LABELS = {
    viewer: 'Interactive Reader (Choose After)',
    'txt-plain': 'Plain Text (.txt)',
    'txt-time': 'Timestamped Text (.txt)',
    srt: 'SRT Subtitles (.srt)',
    vtt: 'WebVTT Subtitles (.vtt)',
    xlsx: 'Excel Workbook (.xlsx)',
    csv: 'CSV (UTF-8 BOM)',
    json: 'JSON (.json)',
  };

  const state = {
    theme: localStorage.getItem('TubeMetrix_theme') || localStorage.getItem('theme') || 'dark',
    discoveredMeta: null,     // Response from /transcript-tracks
    selectedTrackKeys: [],    // Keys selected by user in chooser
    extractedMap: {},         // trackKey -> response payload
    activeTrackKey: '',       // Currently displayed track in reader
    selectedFormat: 'viewer', // Preferred download format
    viewMode: 'timestamps',   // 'timestamps' | 'paragraph'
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
    formatSelect: document.getElementById('transcriptFormatSelect'),
    fetchBtn: document.getElementById('startTranscriptBtn'),

    quotaBanner: document.getElementById('transcriptQuotaBanner'),

    // Step 2 Multi-Track Chooser Card
    chooserCard: document.getElementById('trTrackChooserCard'),
    chooserThumb: document.getElementById('trChooserThumb'),
    chooserTitle: document.getElementById('trChooserTitle'),
    chooserMeta: document.getElementById('trChooserMeta'),
    chooserCheckboxes: document.getElementById('trTrackCheckboxes'),
    chooserSelectAllBtn: document.getElementById('trSelectAllTracksBtn'),
    chooserBestOnlyBtn: document.getElementById('trBestTrackOnlyBtn'),
    chooserFormatSelect: document.getElementById('trChooserFormatSelect'),
    chooserExtractBtn: document.getElementById('trExtractSelectedBtn'),

    statusCard: document.getElementById('transcriptStatusCard'),
    statusText: document.getElementById('transcriptStatusText'),
    errorCard: document.getElementById('transcriptErrorCard'),
    errorText: document.getElementById('transcriptErrorText'),

    resultsSection: document.getElementById('transcriptResultsSection'),
    extractedTabs: document.getElementById('trExtractedTabs'),
    unlockBanner: document.getElementById('trUnlockBanner'),
    thumbImg: document.getElementById('trVideoThumb'),
    videoTitle: document.getElementById('trVideoTitle'),
    videoMeta: document.getElementById('trVideoMeta'),
    statLines: document.getElementById('trStatLines'),
    statWords: document.getElementById('trStatWords'),
    statReadTime: document.getElementById('trStatReadTime'),
    statTrackType: document.getElementById('trStatTrackType'),
    langSelect: document.getElementById('transcriptLangSelect'),
    langWrap: document.getElementById('transcriptLangWrap'),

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

  function getActiveTranscript() {
    return state.extractedMap[state.activeTrackKey] || null;
  }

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

  function safeFileSlug(title, videoId, langTag = '') {
    const cleanTitle = String(title || videoId || 'transcript')
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 48);
    const cleanLang = langTag ? `_${String(langTag).replace(/[^a-zA-Z0-9_-]+/g, '')}` : '';
    return `${cleanTitle || videoId || 'transcript'}${cleanLang}`;
  }

  function renderQuotaBanner() {
    if (!el.quotaBanner) return;
    const auth = window.TubeMetrixAuth;
    if (!auth) return;

    if (!auth.isLoggedIn?.()) {
      el.quotaBanner.innerHTML = `
        <span>🔒 <strong>Google Sign-In Required to Extract:</strong> Scan tracks free anytime &bull; Sign in for <strong>${FREE_WORDS_WEEKLY.toLocaleString()} Free Transcript Words / Week</strong> (all 7 formats), then <strong>1 Credit = ${WORDS_PER_CREDIT.toLocaleString()} Words</strong>.</span>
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

  function showLoading(msg) {
    if (el.errorCard) el.errorCard.style.display = 'none';
    if (el.statusCard) el.statusCard.style.display = 'flex';
    if (el.statusText) el.statusText.textContent = msg || 'Working...';
  }

  function hideLoading() {
    if (el.statusCard) el.statusCard.style.display = 'none';
  }

  function showError(msg) {
    hideLoading();
    if (el.errorCard) el.errorCard.style.display = 'flex';
    if (el.errorText) el.errorText.textContent = msg || 'Could not extract transcript.';
  }

  async function callPublicApi(endpoint, payload) {
    const getHdrs = async (force = false) => {
      if (force && window.TubeMetrixAuth?.ensurePublicRenderToken) {
        await window.TubeMetrixAuth.ensurePublicRenderToken(true);
      }
      return window.TubeMetrixAuth?.getRenderHeaders
        ? await window.TubeMetrixAuth.getRenderHeaders('public')
        : { 'Content-Type': 'application/json' };
    };
    let resp = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: await getHdrs(false),
      body: JSON.stringify(payload),
    });
    if (resp.status === 401) {
      resp = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: await getHdrs(true),
        body: JSON.stringify(payload),
      });
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok && !data.error) {
      throw new Error(data.detail || `Server error (${resp.status}).`);
    }
    return data;
  }

  async function callEdgeFallback(payload) {
    const resp = await fetch('/api/youtube/transcript-edge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok && !data.error) {
      throw new Error(data.message || data.detail || `Edge fallback error (${resp.status}).`);
    }
    return data;
  }

  async function callExtractApi(payload, retryCount = 1) {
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
      return callExtractApi(payload, retryCount - 1);
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok && !data.error) {
      throw new Error(data.detail || `Server error (${resp.status}).`);
    }
    return data;
  }

  function syncFormatSelects(fmt) {
    state.selectedFormat = fmt || 'viewer';
    if (el.formatSelect && el.formatSelect.value !== state.selectedFormat) {
      el.formatSelect.value = state.selectedFormat;
    }
    if (el.chooserFormatSelect && el.chooserFormatSelect.value !== state.selectedFormat) {
      el.chooserFormatSelect.value = state.selectedFormat;
    }
    updateChooserCtaLabel();
  }

  function updateChooserCtaLabel() {
    if (!el.chooserExtractBtn) return;
    const n = state.selectedTrackKeys.length;
    const fmtText = state.selectedFormat === 'viewer'
      ? 'Reader + All Formats'
      : (FORMAT_LABELS[state.selectedFormat] || state.selectedFormat);
    el.chooserExtractBtn.disabled = n === 0 || state.isLoading;
    el.chooserExtractBtn.textContent = n === 0
      ? 'Select at least 1 track'
      : `⬇ Extract ${n} Track${n > 1 ? 's' : ''} → ${fmtText}`;
  }

  function renderTrackChooser(meta) {
    if (!el.chooserCard || !el.chooserCheckboxes) return;
    const tracks = Array.isArray(meta.available_tracks) ? meta.available_tracks : [];
    state.discoveredMeta = meta;
    state.selectedTrackKeys = tracks.length ? [tracks[0].key] : [];

    if (el.chooserThumb) {
      el.chooserThumb.src = meta.thumbnail || `https://i.ytimg.com/vi/${meta.video_id}/hqdefault.jpg`;
      el.chooserThumb.alt = meta.title || 'YouTube Video Thumbnail';
    }
    if (el.chooserTitle) el.chooserTitle.textContent = meta.title || `Video [${meta.video_id}]`;
    if (el.chooserMeta) {
      el.chooserMeta.textContent = `${meta.channel || 'YouTube'} • ${formatDuration(meta.duration_sec)} • ${tracks.length} subtitle tracks available`;
    }

    el.chooserCheckboxes.innerHTML = tracks.map((t, idx) => {
      const isChecked = idx === 0;
      const badgeCls = t.is_auto_generated ? 'auto' : 'manual';
      const badgeTxt = t.is_auto_generated ? 'Auto ASR' : 'Manual CC';
      return `
        <label class="tr-track-option ${isChecked ? 'selected' : ''}" data-track-card="${escapeHtml(t.key)}">
          <input type="checkbox" class="tr-track-checkbox" value="${escapeHtml(t.key)}" ${isChecked ? 'checked' : ''}>
          <div class="tr-track-info">
            <span class="tr-track-name">${escapeHtml(t.name)}</span>
            <span class="tr-track-code">${escapeHtml(t.language_code)}</span>
          </div>
          <span class="tr-track-badge ${badgeCls}">${badgeTxt}</span>
        </label>
      `;
    }).join('');

    el.chooserCheckboxes.querySelectorAll('.tr-track-checkbox').forEach((cb) => {
      cb.addEventListener('change', () => {
        const card = cb.closest('.tr-track-option');
        card?.classList.toggle('selected', cb.checked);
        state.selectedTrackKeys = Array.from(el.chooserCheckboxes.querySelectorAll('.tr-track-checkbox:checked')).map((x) => x.value);
        updateChooserCtaLabel();
      });
    });

    if (el.chooserFormatSelect) el.chooserFormatSelect.value = state.selectedFormat;
    updateChooserCtaLabel();
    el.chooserCard.style.display = 'block';
    el.chooserCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ── Format Builders for a Specific Data Object ──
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

  function getFilteredSegmentsFor(data, applyFilter = true) {
    const all = data?.segments || [];
    if (!applyFilter) return all;
    const q = (state.searchQuery || '').trim().toLowerCase();
    if (!q) return all;
    return all.filter((s) => (s.text || '').toLowerCase().includes(q) || (s.timestamp || '').toLowerCase().includes(q));
  }

  function getPlainTextContent(data = getActiveTranscript(), applyFilter = true) {
    if (!data) return '';
    return buildParagraphs(getFilteredSegmentsFor(data, applyFilter)).map((p) => p.text).join('\n\n');
  }

  function getTimestampedTextContent(data = getActiveTranscript(), applyFilter = true) {
    if (!data) return '';
    const header = [
      `Title: ${data.title || ''}`,
      `Channel: ${data.channel || ''}`,
      `Video URL: https://www.youtube.com/watch?v=${data.video_id}`,
      `Language: ${data.selected_language_name || data.selected_language} (${data.is_auto_generated ? 'Auto-Generated' : 'Manual'})`,
      `Exported by: TubeMetrix.net (15,000 Words/Wk Free • 1 CR = 15,000 Words)`,
      '================================================================================',
      '',
    ];
    const lines = getFilteredSegmentsFor(data, applyFilter).map((s) => `[${s.timestamp}] ${s.text}`);
    return header.concat(lines).join('\n');
  }

  function getSrtContent(data = getActiveTranscript(), applyFilter = true) {
    return getFilteredSegmentsFor(data, applyFilter).map((s, i) => (
      `${i + 1}\n${formatSubtitleTime(s.start_ms, ',')} --> ${formatSubtitleTime(s.end_ms, ',')}\n${s.text}\n`
    )).join('\n');
  }

  function getVttContent(data = getActiveTranscript(), applyFilter = true) {
    const cues = getFilteredSegmentsFor(data, applyFilter).map((s) => (
      `${formatSubtitleTime(s.start_ms, '.')} --> ${formatSubtitleTime(s.end_ms, '.')}\n${s.text}\n`
    )).join('\n');
    return `WEBVTT\nKind: captions\nLanguage: ${data?.selected_language || 'en'}\n\n${cues}`;
  }

  function getCsvContent(data = getActiveTranscript(), applyFilter = true) {
    if (!data) return '';
    const rows = ['Index,Timestamp,StartSec,EndSec,DurationSec,Language,Text,VideoTitle,VideoID'];
    getFilteredSegmentsFor(data, applyFilter).forEach((s, i) => {
      rows.push([
        i + 1,
        `"${String(s.timestamp || '').replace(/"/g, '""')}"`,
        (Number(s.start_ms || 0) / 1000).toFixed(2),
        (Number(s.end_ms || 0) / 1000).toFixed(2),
        (Number(s.duration_ms || 0) / 1000).toFixed(2),
        `"${String(data.selected_language || '').replace(/"/g, '""')}"`,
        `"${String(s.text || '').replace(/"/g, '""')}"`,
        `"${String(data.title || '').replace(/"/g, '""')}"`,
        data.video_id || '',
      ].join(','));
    });
    return '\uFEFF' + rows.join('\r\n');
  }

  function getJsonContent(data = getActiveTranscript(), applyFilter = true) {
    if (!data) return '';
    const segs = getFilteredSegmentsFor(data, applyFilter);
    return JSON.stringify({
      video_id: data.video_id,
      title: data.title,
      channel: data.channel,
      duration_sec: data.duration_sec,
      language: data.selected_language,
      language_name: data.selected_language_name,
      is_auto_generated: data.is_auto_generated,
      total_segments: segs.length,
      word_count: data.word_count,
      transcript_plain: getPlainTextContent(data, applyFilter),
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

  function exportExcelWorkbook(data = getActiveTranscript(), applyFilter = true) {
    if (!data) return;
    const segs = getFilteredSegmentsFor(data, applyFilter);
    const slug = safeFileSlug(data.title, data.video_id, data.selected_language);
    if (window.XLSX && window.XLSX.utils) {
      const aoa = [['Index', 'Timestamp', 'StartSec', 'EndSec', 'DurationSec', 'Language', 'Text', 'VideoTitle', 'VideoID']];
      segs.forEach((s, i) => {
        aoa.push([
          i + 1,
          s.timestamp || '',
          Number((Number(s.start_ms || 0) / 1000).toFixed(2)),
          Number((Number(s.end_ms || 0) / 1000).toFixed(2)),
          Number((Number(s.duration_ms || 0) / 1000).toFixed(2)),
          data.selected_language || '',
          s.text || '',
          data.title || '',
          data.video_id || '',
        ]);
      });
      const wb = window.XLSX.utils.book_new();
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [{ wch: 7 }, { wch: 11 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 11 }, { wch: 68 }, { wch: 32 }, { wch: 14 }];
      window.XLSX.utils.book_append_sheet(wb, ws, 'Transcript');
      const out = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      triggerDownload(
        new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `TubeMetrix_Transcript_${slug}.xlsx`
      );
      return;
    }
    const html = `<html><head><meta charset="UTF-8"></head><body><table border="1"><tr><th>Index</th><th>Timestamp</th><th>StartSec</th><th>EndSec</th><th>Language</th><th>Text</th></tr>${segs.map((s, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(s.timestamp)}</td><td>${(s.start_ms / 1000).toFixed(2)}</td><td>${(s.end_ms / 1000).toFixed(2)}</td><td>${escapeHtml(data.selected_language)}</td><td>${escapeHtml(s.text)}</td></tr>`).join('')}</table></body></html>`;
    triggerDownload('\uFEFF' + html, `TubeMetrix_Transcript_${slug}.xls`, 'application/vnd.ms-excel;charset=utf-8');
  }

  function downloadInFormat(data, fmt, applyFilter = false) {
    if (!data || !fmt || fmt === 'viewer') return;
    const slug = safeFileSlug(data.title, data.video_id, data.selected_language);
    if (fmt === 'txt-plain') {
      triggerDownload(getPlainTextContent(data, applyFilter), `TubeMetrix_Transcript_${slug}_plain.txt`, 'text/plain;charset=utf-8');
    } else if (fmt === 'txt-time') {
      triggerDownload(getTimestampedTextContent(data, applyFilter), `TubeMetrix_Transcript_${slug}_timestamps.txt`, 'text/plain;charset=utf-8');
    } else if (fmt === 'srt') {
      triggerDownload(getSrtContent(data, applyFilter), `TubeMetrix_Subtitles_${slug}.srt`, 'application/x-subrip;charset=utf-8');
    } else if (fmt === 'vtt') {
      triggerDownload(getVttContent(data, applyFilter), `TubeMetrix_Subtitles_${slug}.vtt`, 'text/vtt;charset=utf-8');
    } else if (fmt === 'xlsx') {
      exportExcelWorkbook(data, applyFilter);
    } else if (fmt === 'csv') {
      triggerDownload(getCsvContent(data, applyFilter), `TubeMetrix_Transcript_${slug}.csv`, 'text/csv;charset=utf-8');
    } else if (fmt === 'json') {
      triggerDownload(getJsonContent(data, applyFilter), `TubeMetrix_Transcript_${slug}.json`, 'application/json;charset=utf-8');
    }
  }

  function highlightMatch(text, query) {
    const safe = escapeHtml(text);
    const q = String(query || '').trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${escapedQ})`, 'ig');
    return safe.replace(re, '<mark class="tr-highlight">$1</mark>');
  }

  function renderExtractedTabs() {
    if (!el.extractedTabs) return;
    const keys = Object.keys(state.extractedMap);
    if (keys.length <= 1) {
      el.extractedTabs.style.display = 'none';
      el.extractedTabs.innerHTML = '';
      return;
    }
    el.extractedTabs.style.display = 'flex';
    el.extractedTabs.innerHTML = keys.map((k) => {
      const d = state.extractedMap[k];
      const active = k === state.activeTrackKey;
      const label = `${d.selected_language_name || d.selected_language}${d.is_auto_generated ? ' (Auto)' : ''}`;
      return `<button type="button" class="tr-extracted-tab ${active ? 'active' : ''}" data-ext-tab="${escapeHtml(k)}">${escapeHtml(label)} (${Number(d.word_count || 0).toLocaleString()}w)</button>`;
    }).join('');
    el.extractedTabs.querySelectorAll('.tr-extracted-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-ext-tab');
        if (k && state.extractedMap[k]) {
          renderResults(state.extractedMap[k], { scroll: false });
        }
      });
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
          Weekly free allowance ended at ${Number(data.word_count || 0).toLocaleString()} words. Unlock all ${totalAvail.toLocaleString()} words for <strong>${neededCr} Credit${neededCr > 1 ? 's' : ''}</strong> (Balance: ${bal} CR).
        </div>
      </div>
      <button type="button" class="tr-quota-cta" id="trUnlockFullBtn">🔓 Unlock Full Transcript (${neededCr} CR) →</button>
    `;

    document.getElementById('trUnlockFullBtn')?.addEventListener('click', () => {
      extractTracks([data.selected_track_key], { forceCredits: true, format: state.selectedFormat });
    });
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
      const badge = t.is_auto_generated ? ' (Auto ASR)' : ' (Manual)';
      const loadedMark = state.extractedMap[t.key] ? ' ✓' : '';
      const sel = t.key === data.selected_track_key ? 'selected' : '';
      return `<option value="${escapeHtml(t.key)}" ${sel}>${escapeHtml(t.name)}${badge}${loadedMark}</option>`;
    }).join('');
  }

  function renderTranscriptBody() {
    const data = getActiveTranscript();
    if (!data || !el.bodyContainer) return;
    const all = data.segments || [];
    const filtered = getFilteredSegmentsFor(data, true);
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

    const vid = data.video_id;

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

  function renderResults(data, { scroll = true } = {}) {
    state.activeTrackKey = data.selected_track_key || 'default';
    state.extractedMap[state.activeTrackKey] = data;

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

    renderExtractedTabs();
    renderLanguageSelect(data);
    renderUnlockBanner(data);
    renderTranscriptBody();
    renderQuotaBanner();
    if (scroll && el.resultsSection) {
      el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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

  async function scanTracksAndRun() {
    if (state.isLoading) return;
    const raw = el.urlInput?.value?.trim() || '';
    const vid = extractVideoId(raw);
    if (!vid) {
      showError('Please paste a valid YouTube Video, Shorts, or Live URL (or 11-character video ID).');
      el.urlInput?.focus();
      return;
    }

    // Reset previous video state cleanly when starting a new video URL
    const isSameVid = state.discoveredMeta?.video_id === vid;
    if (!isSameVid) {
      state.extractedMap = {};
      state.activeTrackKey = '';
      if (el.resultsSection) el.resultsSection.style.display = 'none';
      if (el.chooserCard) el.chooserCard.style.display = 'none';
    }

    state.isLoading = true;
    if (el.fetchBtn) el.fetchBtn.disabled = true;
    showLoading('Checking available subtitle & transcript tracks on YouTube...');

    try {
      let meta = null;
      let renderErr = null;
      try {
        meta = await callPublicApi('/transcript-tracks', { url: vid });
      } catch (err) {
        renderErr = err;
      }

      if (!meta || !meta.success || !Array.isArray(meta.available_tracks) || !meta.available_tracks.length) {
        showLoading('Retrying caption track lookup via Cloudflare Edge...');
        try {
          const edgeMeta = await callEdgeFallback({ action: 'tracks', url: vid });
          if (edgeMeta?.success && Array.isArray(edgeMeta.available_tracks) && edgeMeta.available_tracks.length) {
            meta = edgeMeta;
          } else if (edgeMeta?.error === 'YOUTUBE_BOT_BLOCKED' || !meta) {
            meta = edgeMeta;
          }
        } catch {
          // keep render response / error
        }
      }

      if (!meta || !meta.success || !Array.isArray(meta.available_tracks) || !meta.available_tracks.length) {
        if (renderErr && !meta) throw renderErr;
        showError(meta?.message || meta?.error || 'No captions or auto-generated transcripts were found for this video on YouTube.');
        return;
      }

      hideLoading();
      state.discoveredMeta = meta;

      if (meta.available_tracks.length === 1) {
        // Single-track video -> extract immediately without interrupting user
        state.isLoading = false;
        if (el.fetchBtn) el.fetchBtn.disabled = false;
        await extractTracks([meta.available_tracks[0].key], { format: state.selectedFormat });
        return;
      }

      // Multi-track video -> let user pick exact language track(s) & format before spending words/credits
      renderTrackChooser(meta);
    } catch (err) {
      showError(err?.message || 'Could not check subtitle tracks. Please retry.');
    } finally {
      state.isLoading = false;
      if (el.fetchBtn) el.fetchBtn.disabled = false;
    }
  }

  async function extractTracks(trackKeys, { forceCredits = false, format = state.selectedFormat } = {}) {
    if (state.isLoading) return;
    const keys = Array.isArray(trackKeys) && trackKeys.length ? trackKeys : [''];
    const raw = el.urlInput?.value?.trim() || state.discoveredMeta?.video_id || '';
    const vid = extractVideoId(raw);
    if (!vid) {
      showError('Please paste a valid YouTube Video or Shorts URL.');
      return;
    }

    // Verify Sign-In & Quota before extraction (0 deducted upfront)
    if (window.TubeMetrixAuth) {
      if (window.TubeMetrixAuth.whenReady) await window.TubeMetrixAuth.whenReady();
      if (!window.TubeMetrixAuth.isLoggedIn?.()) {
        window.TubeMetrixAuth.openAuthModal?.(
          `Sign in with Google for ${FREE_WORDS_WEEKLY.toLocaleString()} Free Transcript Words every week (TXT, SRT, VTT, Excel & CSV included).`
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
    }

    state.isLoading = true;
    if (el.fetchBtn) el.fetchBtn.disabled = true;
    if (el.chooserExtractBtn) el.chooserExtractBtn.disabled = true;

    const completedList = [];
    const failedList = [];

    try {
      for (let idx = 0; idx < keys.length; idx++) {
        const langKey = keys[idx];
        const trackMeta = state.discoveredMeta?.available_tracks?.find((t) => t.key === langKey);
        const trackLabel = trackMeta ? `${trackMeta.name}${trackMeta.is_auto_generated ? ' (Auto)' : ''}` : (langKey || 'Default Track');
        showLoading(`Extracting track ${idx + 1}/${keys.length}: ${trackLabel}...`);

        // Re-check current quota mode before EACH track so free pool -> credits transition never misfires
        let trackForceCredits = forceCredits;
        let authReason = 'free';
        if (window.TubeMetrixAuth?.authorizeRun) {
          const preOk = await window.TubeMetrixAuth.authorizeRun(1, {
            mode: 'transcript',
            credits: 1,
            forceCredits: trackForceCredits,
            checkOnly: true,
            silent: idx > 0,
          });
          if (!preOk) {
            if (idx > 0 && completedList.length) break;
            return;
          }
          authReason = window.TubeMetrixAuth?.getLastRunAuth?.()?.reason || 'free';
          if (authReason === 'credits_preview') trackForceCredits = true;
        }

        const payload = { url: vid };
        if (langKey) payload.language = langKey;

        let res = null;
        try {
          res = await callExtractApi(payload);
        } catch {
          res = null;
        }
        if (!res || !res.success || !Array.isArray(res.segments) || !res.segments.length) {
          try {
            const edgeRes = await callEdgeFallback({ action: 'fetch', url: vid, language: langKey || '' });
            if (edgeRes?.success && Array.isArray(edgeRes.segments) && edgeRes.segments.length) {
              res = edgeRes;
            } else if (!res && edgeRes) {
              res = edgeRes;
            }
          } catch {
            // keep primary result
          }
        }
        if (!res || !res.success || !Array.isArray(res.segments) || !res.segments.length) {
          failedList.push(res?.message || res?.error || `${trackLabel}: empty captions`);
          continue;
        }

        const fetchedWords = Math.max(1, Number(res.word_count || 0));
        if (window.TubeMetrixAuth?.authorizeRun) {
          if (authReason === 'free' && !trackForceCredits) {
            const okFree = await window.TubeMetrixAuth.authorizeRun(fetchedWords, {
              mode: 'transcript',
              count: fetchedWords,
              silent: true,
            });
            if (!okFree) throw new Error('Could not verify weekly transcript quota.');
          } else {
            const needCr = Math.max(1, Math.ceil(fetchedWords / WORDS_PER_CREDIT));
            const okCr = await window.TubeMetrixAuth.authorizeRun(fetchedWords, {
              mode: 'transcript',
              count: fetchedWords,
              credits: needCr,
              forceCredits: true,
              silent: true,
            });
            if (!okCr) throw new Error('Could not settle transcript credits.');
          }
        }

        completedList.push(res);
        state.extractedMap[res.selected_track_key || langKey || 'default'] = res;
      }

      hideLoading();

      if (!completedList.length) {
        showError(failedList[0] || 'Caption track was listed by YouTube, but returned empty transcript text (0 words charged).');
        renderQuotaBanner();
        return;
      }

      if (el.chooserCard) el.chooserCard.style.display = 'none';
      renderResults(completedList[0], { scroll: true });

      // Trigger automatic file download(s) if user picked a specific format
      if (format && format !== 'viewer') {
        completedList.forEach((item, i) => {
          setTimeout(() => downloadInFormat(item, format, false), i * 320);
        });
      }
    } catch (err) {
      showError(err?.message || 'Failed to extract transcript.');
    } finally {
      state.isLoading = false;
      if (el.fetchBtn) el.fetchBtn.disabled = false;
      updateChooserCtaLabel();
    }
  }

  function wireEvents() {
    el.themeToggleBtn?.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    window.addEventListener('tubemetrix:auth-updated', renderQuotaBanner);

    el.pasteBtn?.addEventListener('click', async () => {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && el.urlInput) el.urlInput.value = clip.trim();
      } catch {
        el.urlInput?.focus();
      }
    });

    el.sampleBtn?.addEventListener('click', () => {
      if (el.urlInput) el.urlInput.value = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      scanTracksAndRun();
    });

    el.formatSelect?.addEventListener('change', () => syncFormatSelects(el.formatSelect.value));
    el.chooserFormatSelect?.addEventListener('change', () => syncFormatSelects(el.chooserFormatSelect.value));

    el.fetchBtn?.addEventListener('click', scanTracksAndRun);

    el.urlInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        scanTracksAndRun();
      }
    });

    el.chooserSelectAllBtn?.addEventListener('click', () => {
      if (!el.chooserCheckboxes) return;
      el.chooserCheckboxes.querySelectorAll('.tr-track-checkbox').forEach((cb) => {
        cb.checked = true;
        cb.closest('.tr-track-option')?.classList.add('selected');
      });
      state.selectedTrackKeys = Array.from(el.chooserCheckboxes.querySelectorAll('.tr-track-checkbox:checked')).map((x) => x.value);
      updateChooserCtaLabel();
    });

    el.chooserBestOnlyBtn?.addEventListener('click', () => {
      if (!el.chooserCheckboxes) return;
      const allCbs = Array.from(el.chooserCheckboxes.querySelectorAll('.tr-track-checkbox'));
      allCbs.forEach((cb, i) => {
        cb.checked = i === 0;
        cb.closest('.tr-track-option')?.classList.toggle('selected', i === 0);
      });
      state.selectedTrackKeys = allCbs.length ? [allCbs[0].value] : [];
      updateChooserCtaLabel();
    });

    el.chooserExtractBtn?.addEventListener('click', () => {
      extractTracks(state.selectedTrackKeys, { format: state.selectedFormat });
    });

    el.langSelect?.addEventListener('change', () => {
      const chosen = el.langSelect.value;
      if (!chosen) return;
      if (state.extractedMap[chosen]) {
        renderResults(state.extractedMap[chosen], { scroll: false });
        return;
      }
      extractTracks([chosen], { format: state.selectedFormat });
    });

    el.searchInput?.addEventListener('input', () => {
      state.searchQuery = el.searchInput.value;
      renderTranscriptBody();
    });

    el.modeTimestampsBtn?.addEventListener('click', () => {
      state.viewMode = 'timestamps';
      el.modeTimestampsBtn.classList.add('active');
      el.modeParagraphBtn?.classList.remove('active');
      renderTranscriptBody();
    });

    el.modeParagraphBtn?.addEventListener('click', () => {
      state.viewMode = 'paragraph';
      el.modeParagraphBtn.classList.add('active');
      el.modeTimestampsBtn?.classList.remove('active');
      renderTranscriptBody();
    });

    el.copyPlainBtn?.addEventListener('click', () => copyWithFeedback(el.copyPlainBtn, getPlainTextContent(getActiveTranscript(), true)));
    el.copyTimestampsBtn?.addEventListener('click', () => copyWithFeedback(el.copyTimestampsBtn, getTimestampedTextContent(getActiveTranscript(), true)));

    el.dlTxtPlainBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'txt-plain', true));
    el.dlTxtTimeBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'txt-time', true));
    el.dlSrtBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'srt', true));
    el.dlVttBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'vtt', true));
    el.dlXlsxBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'xlsx', true));
    el.dlCsvBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'csv', true));
    el.dlJsonBtn?.addEventListener('click', () => downloadInFormat(getActiveTranscript(), 'json', true));

    el.aiSummaryBtn?.addEventListener('click', () => {
      const d = getActiveTranscript();
      if (!d) return;
      const prompt = `Summarize this YouTube video ("${d.title}") into:\n1. One-sentence thesis\n2. 5 bullet key takeaways with [MM:SS] timestamps\n3. Actionable steps mentioned\n\nTRANSCRIPT:\n${getTimestampedTextContent(d, true)}`;
      copyWithFeedback(el.aiSummaryBtn, prompt);
    });

    el.aiTakeawaysBtn?.addEventListener('click', () => {
      const d = getActiveTranscript();
      if (!d) return;
      const prompt = `Turn this YouTube transcript ("${d.title}") into structured study flashcards & Q&A notes so I can revise in 3 minutes:\n\n${getPlainTextContent(d, true)}`;
      copyWithFeedback(el.aiTakeawaysBtn, prompt);
    });

    el.aiBlogBtn?.addEventListener('click', () => {
      const d = getActiveTranscript();
      if (!d) return;
      const prompt = `Convert this YouTube video transcript ("${d.title}") into a clear SEO article outline with H2 headings, bullet takeaways, and timestamp citations:\n\n${getTimestampedTextContent(d, true)}`;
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
    const qFmt = params.get('format') || '';
    if (qFmt && FORMAT_LABELS[qFmt]) syncFormatSelects(qFmt);
    if (qUrl && el.urlInput) {
      el.urlInput.value = qUrl;
      scanTracksAndRun();
    }
  }

  init();
})();
