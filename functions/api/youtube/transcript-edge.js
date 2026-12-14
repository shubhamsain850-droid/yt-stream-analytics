import { resolveRequestIdentity } from '../../_shared/context.js';
import { buildQuotaSnapshot } from '../../_shared/db.js';
import { TRANSCRIPT_WORDS_PER_CREDIT, jsonResponse } from '../../_shared/security.js';

const YT_KEY = 'AIzaSyAO_FJ2SlqAE4AqClSpNX8xydHGNeZaL0F';
const ANDROID_UA = 'com.google.android.youtube/21.26.364 (Linux; U; Android 11) gzip';
const IOS_UA = 'com.google.ios.youtube/21.26.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)';
const VR_UA =
  'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip';
const SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.5 Safari/605.1.15,gzip(gfe)';
const WEB_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function extractVideoId(input) {
  const raw = String(input || '').trim();
  const m = raw.match(/(?:v=|\/|be\/|shorts\/|live\/)([0-9A-Za-z_-]{11})/);
  if (m) return m[1];
  return /^[0-9A-Za-z_-]{11}$/.test(raw) ? raw : '';
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function formatOffsetMs(ms) {
  const totalS = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

function trackLabel(tr) {
  const n = tr?.name;
  if (n && typeof n === 'object') {
    if (n.simpleText) return String(n.simpleText).trim();
    if (Array.isArray(n.runs)) {
      return n.runs.map((r) => String(r?.text || '')).join('').trim();
    }
  }
  return String(tr?.languageCode || 'Unknown').trim();
}

function buildSegmentsFromRaw(rawItems) {
  const segments = [];
  for (let i = 0; i < rawItems.length; i++) {
    const [startMs, durMs, text] = rawItems[i];
    const rawEnd = startMs + (durMs > 0 ? durMs : 3000);
    let endMs = rawEnd;
    if (i + 1 < rawItems.length && rawItems[i + 1][0] > startMs) {
      endMs = Math.min(rawEnd, rawItems[i + 1][0]);
      if (endMs <= startMs) endMs = rawEnd;
    }
    segments.push({
      idx: i + 1,
      start_ms: startMs,
      end_ms: endMs,
      duration_ms: Math.max(1, endMs - startMs),
      start_sec: Math.round((startMs / 1000) * 100) / 100,
      timestamp: formatOffsetMs(startMs) || '0:00',
      text,
    });
  }
  return segments;
}

function parseXmlAttr(attrStr, key) {
  const m = attrStr.match(new RegExp(`\\b${key}\\s*=\\s*["']([^"']*)["']`, 'i'));
  return m ? m[1] : null;
}

function parseTimedtextXml(xmlText) {
  if (!xmlText || !xmlText.includes('<')) return [];
  const rawItems = [];
  const pMatches = Array.from(xmlText.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi));
  const textMatches = pMatches.length
    ? pMatches
    : Array.from(xmlText.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/gi));

  for (const m of textMatches) {
    const attrs = m[1] || '';
    const inner = (m[2] || '').replace(/<[^>]+>/g, ' ');
    const cleanTxt = decodeHtmlEntities(inner).replace(/\s+/g, ' ').trim();
    if (!cleanTxt) continue;

    const tAttr = parseXmlAttr(attrs, 't');
    const dAttr = parseXmlAttr(attrs, 'd');
    const startAttr = parseXmlAttr(attrs, 'start');
    const durAttr = parseXmlAttr(attrs, 'dur');

    let startMs = 0;
    let durMs = 0;
    if (tAttr !== null) {
      startMs = Math.max(0, Math.round(parseFloat(tAttr) || 0));
      durMs = Math.max(0, Math.round(parseFloat(dAttr || '0') || 0));
    } else {
      startMs = Math.max(0, Math.round((parseFloat(startAttr || '0') || 0) * 1000));
      durMs = Math.max(0, Math.round((parseFloat(durAttr || '0') || 0) * 1000));
    }
    rawItems.push([startMs, durMs, cleanTxt]);
  }
  return buildSegmentsFromRaw(rawItems);
}

function vttTsToMs(tsStr) {
  const clean = String(tsStr || '').trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const [h, m, s] = [parseInt(parts[0], 10) || 0, parseInt(parts[1], 10) || 0, parseFloat(parts[2]) || 0];
    return Math.max(0, Math.round((h * 3600 + m * 60 + s) * 1000));
  }
  if (parts.length === 2) {
    const [m, s] = [parseInt(parts[0], 10) || 0, parseFloat(parts[1]) || 0];
    return Math.max(0, Math.round((m * 60 + s) * 1000));
  }
  return 0;
}

function parseVttText(vttText) {
  if (!vttText || !vttText.includes('-->')) return [];
  const blocks = vttText.trim().split(/\r?\n\r?\n+/);
  const rawItems = [];
  let prevTail = '';
  for (const blk of blocks) {
    const lines = blk
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const tsIdx = lines.findIndex((l) => l.includes('-->'));
    if (tsIdx < 0) continue;
    const mTs = lines[tsIdx].match(
      /^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})\s+-->\s+(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})/
    );
    if (!mTs) continue;
    const startMs = vttTsToMs(mTs[1]);
    const endMs = vttTsToMs(mTs[2]);
    const cueLines = [];
    for (const ln of lines.slice(tsIdx + 1)) {
      const plain = decodeHtmlEntities(ln.replace(/<[^>]+>/g, ''))
        .replace(/\s+/g, ' ')
        .trim();
      if (plain && plain !== prevTail) cueLines.push(plain);
    }
    const txt = cueLines.join(' ').replace(/\s+/g, ' ').trim();
    if (!txt || txt === prevTail) continue;
    prevTail = txt;
    rawItems.push([startMs, Math.max(0, endMs - startMs), txt]);
  }
  return buildSegmentsFromRaw(rawItems);
}

async function fetchSegmentsForUrl(baseUrl, ua) {
  if (!baseUrl) return [];
  const baseNoFmt = baseUrl
    .replace(/([?&])fmt=[^&]*(&?)/g, (_, p1, p2) => (p2 ? p1 : ''))
    .replace(/[?&]$/, '');
  const sep = baseNoFmt.includes('?') ? '&' : '?';
  const candidates = [
    [baseUrl, 'xml'],
    [`${baseNoFmt}${sep}fmt=srv1`, 'xml'],
    [baseNoFmt, 'xml'],
    [`${baseNoFmt}${sep}fmt=vtt`, 'vtt'],
  ];
  const seen = new Set();
  for (const [u, kind] of candidates) {
    if (!u || seen.has(u)) continue;
    seen.add(u);
    try {
      const resp = await fetch(u, {
        headers: {
          'User-Agent': ua,
          Cookie: 'SOCS=CAESEwgDEgk2ODQzMjY3OTgaAmVuIAEaBgiA_LyaBg; CONSENT=YES+cb',
        },
      });
      if (!resp.ok) continue;
      const text = await resp.text();
      if (!text || !text.trim()) continue;
      const segs = kind === 'vtt' ? parseVttText(text) : parseTimedtextXml(text);
      if (segs.length) return segs;
    } catch {
      continue;
    }
  }
  return [];
}

async function queryPlayerTracks(videoId) {
  const out = {
    title: `Video [${videoId}]`,
    channel: 'YouTube Creator',
    durationSec: 0,
    captionTracks: [],
    translationLangs: [],
    fetchUa: IOS_UA,
    sources: {},
  };

  const clientAttempts = [
    {
      name: 'IOS',
      ua: IOS_UA,
      cNum: '5',
      cVer: '21.26.4',
      context: {
        client: {
          clientName: 'IOS',
          clientVersion: '21.26.4',
          deviceMake: 'Apple',
          deviceModel: 'iPhone16,2',
          osName: 'iPhone',
          osVersion: '18.3.2.22D82',
          hl: 'en',
          gl: 'US',
        },
      },
    },
    {
      name: 'ANDROID',
      ua: ANDROID_UA,
      cNum: '3',
      cVer: '21.26.364',
      context: {
        client: {
          clientName: 'ANDROID',
          clientVersion: '21.26.364',
          androidSdkVersion: 30,
          osName: 'Android',
          osVersion: '11',
          hl: 'en',
          gl: 'US',
        },
      },
    },
    {
      name: 'ANDROID_VR',
      ua: VR_UA,
      cNum: '28',
      cVer: '1.65.10',
      context: {
        client: {
          clientName: 'ANDROID_VR',
          clientVersion: '1.65.10',
          deviceMake: 'Oculus',
          deviceModel: 'Quest 3',
          androidSdkVersion: 32,
          osName: 'Android',
          osVersion: '12L',
          hl: 'en',
          gl: 'US',
        },
      },
    },
    {
      name: 'WEB_EMBEDDED',
      ua: SAFARI_UA,
      cNum: '56',
      cVer: '2.20260708.00.00',
      context: {
        client: {
          clientName: 'WEB_EMBEDDED_PLAYER',
          clientVersion: '2.20260708.00.00',
          hl: 'en',
          gl: 'US',
        },
        thirdParty: { embedUrl: 'https://www.reddit.com/' },
      },
    },
    {
      name: 'TV_SIMPLY',
      ua: WEB_UA,
      cNum: '75',
      cVer: '1.0',
      context: {
        client: { clientName: 'TVHTML5_SIMPLY', clientVersion: '1.0', hl: 'en', gl: 'US' },
      },
    },
    {
      name: 'VISIONOS',
      ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      cNum: '101',
      cVer: '1.02',
      context: {
        client: {
          clientName: 'VISIONOS',
          clientVersion: '1.02',
          deviceMake: 'Apple',
          deviceModel: 'RealityDevice17,1',
          osName: 'visionOS',
          osVersion: '26.5.23O471',
          hl: 'en',
          gl: 'US',
        },
      },
    },
  ];

  for (const att of clientAttempts) {
    try {
      const r = await fetch(`https://www.youtube.com/youtubei/v1/player?key=${YT_KEY}`, {
        method: 'POST',
        headers: {
          'User-Agent': att.ua,
          'Content-Type': 'application/json',
          'X-YouTube-Client-Name': att.cNum,
          'X-YouTube-Client-Version': att.cVer,
        },
        body: JSON.stringify({ context: att.context, videoId }),
      });
      if (!r.ok) continue;
      const data = await r.json();
      const vd = data?.videoDetails || {};
      if (vd.title && out.title.startsWith('Video [')) out.title = String(vd.title).trim();
      if (vd.author && out.channel === 'YouTube Creator') out.channel = String(vd.author).trim();
      if (vd.lengthSeconds && !out.durationSec) out.durationSec = parseInt(vd.lengthSeconds, 10) || 0;
      const capRen = data?.captions?.playerCaptionsTracklistRenderer || {};
      const tracks = Array.isArray(capRen.captionTracks) ? capRen.captionTracks : [];
      out.sources[att.name] = {
        playability: data?.playabilityStatus?.status || null,
        tracks: tracks.length,
      };
      if (!out.translationLangs.length && Array.isArray(capRen.translationLanguages)) {
        out.translationLangs = capRen.translationLanguages;
      }
      if (tracks.length && !out.captionTracks.length) {
        out.captionTracks = tracks;
        out.fetchUa = att.ua;
      }
    } catch (e) {
      out.sources[att.name] = { error: String(e?.message || e) };
    }
  }

  // Fallback: Watch HTML ytInitialPlayerResponse
  if (!out.captionTracks.length) {
    try {
      const rw = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
        headers: {
          'User-Agent': WEB_UA,
          'Accept-Language': 'en-US,en;q=0.9',
          Cookie: 'SOCS=CAESEwgDEgk2ODQzMjY3OTgaAmVuIAEaBgiA_LyaBg; CONSENT=YES+cb',
        },
      });
      if (rw.ok) {
        const htmlText = await rw.text();
        const mPr = htmlText.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*(?:var\s|<\/script>)/s);
        if (mPr) {
          const pr = JSON.parse(mPr[1]);
          const vd = pr?.videoDetails || {};
          if (vd.title && out.title.startsWith('Video [')) out.title = String(vd.title).trim();
          if (vd.author && out.channel === 'YouTube Creator') out.channel = String(vd.author).trim();
          if (vd.lengthSeconds && !out.durationSec) out.durationSec = parseInt(vd.lengthSeconds, 10) || 0;
          const capRen = pr?.captions?.playerCaptionsTracklistRenderer || {};
          const tracks = Array.isArray(capRen.captionTracks) ? capRen.captionTracks : [];
          out.sources.WATCH = {
            playability: pr?.playabilityStatus?.status || null,
            tracks: tracks.length,
          };
          if (tracks.length) {
            out.captionTracks = tracks;
            out.fetchUa = WEB_UA;
          }
        }
      }
    } catch (e) {
      out.sources.WATCH = { error: String(e?.message || e) };
    }
  }

  return out;
}

async function checkNextHasTranscript(videoId) {
  try {
    const r = await fetch(`https://www.youtube.com/youtubei/v1/next?key=${YT_KEY}`, {
      method: 'POST',
      headers: { 'User-Agent': WEB_UA, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: '2.20261106.00.00', hl: 'en', gl: 'US' } },
        videoId,
      }),
    });
    if (!r.ok) return { title: '', channel: '', hasPanel: false };
    const txt = await r.text();
    const hasPanel = txt.includes('getTranscriptEndpoint');
    const titleM = txt.match(/"videoPrimaryInfoRenderer"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"/);
    const chanM = txt.match(/"videoSecondaryInfoRenderer"[\s\S]*?"owner"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"/);
    return {
      title: titleM ? decodeHtmlEntities(titleM[1]) : '',
      channel: chanM ? decodeHtmlEntities(chanM[1]) : '',
      hasPanel,
    };
  } catch {
    return { title: '', channel: '', hasPanel: false };
  }
}

export async function onRequestPost({ request, env }) {
  const t0 = Date.now();
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const action = String(body?.action || (body?.tracks_only ? 'tracks' : 'fetch')).toLowerCase();
  const videoId = extractVideoId(body?.url || body?.video_id || '');
  if (!videoId) {
    return jsonResponse({ success: false, error: 'INVALID_URL', message: 'Invalid YouTube Video URL or ID.' }, 400);
  }

  if (action !== 'tracks') {
    const { user, guestSubjectKey } = await resolveRequestIdentity(request, env);
    if (!user) {
      return jsonResponse(
        {
          success: false,
          error: 'AUTH_REQUIRED',
          message: 'Sign in with Google for 15,000 free transcript words per week.',
        },
        403
      );
    }
    const quota = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
    const freeRem = Number(quota?.transcriptRemaining || 0);
    if (freeRem <= 0 && Number(user.creditsBalance || 0) < 1) {
      return jsonResponse(
        {
          success: false,
          error: 'QUOTA_EXHAUSTED',
          message: 'Weekly 15,000 free words used. Buy credits (1 CR = 15,000 words) to continue.',
        },
        403
      );
    }
    const budgetCap =
      freeRem > 0 ? freeRem : Math.min(300000, Math.max(TRANSCRIPT_WORDS_PER_CREDIT, user.creditsBalance * TRANSCRIPT_WORDS_PER_CREDIT));
    if (!body?.max_words || Number(body.max_words) > budgetCap) {
      body.max_words = budgetCap;
    }
  }

  const oracleUrl = String(env?.ORACLE_TRANSCRIPT_URL || '').trim().replace(/\/+$/, '');
  const oracleKey = String(env?.ORACLE_TRANSCRIPT_KEY || '').trim();
  if (oracleUrl) {
    const urlsToTry = [];
    const mIp = oracleUrl.match(/^http:\/\/(\d+\.\d+\.\d+\.\d+)(:\d+)?$/);
    if (mIp) {
      urlsToTry.push(`http://${mIp[1]}.sslip.io${mIp[2] || ''}`);
    }
    urlsToTry.push(oracleUrl);
    for (const baseTry of urlsToTry) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 35000);
        const rOci = await fetch(`${baseTry}/transcript`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(oracleKey ? { 'X-TM-Oracle-Key': oracleKey } : {}),
          },
          body: JSON.stringify({
            action,
            url: videoId,
            language: body?.language || '',
            translate_to: body?.translate_to || '',
            max_words: Number(body?.max_words || 0),
          }),
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (rOci.ok) {
          const oData = await rOci.json().catch(() => null);
          if (oData && (oData.success || oData.error === 'NO_CAPTIONS_AVAILABLE')) {
            return jsonResponse(oData);
          }
        }
      } catch {
        // Fallback transparently to raw URL / Cloudflare Edge cascade below
      }
    }
  }

  const info = await queryPlayerTracks(videoId);
  const rawTracks = info.captionTracks || [];
  if (!rawTracks.length) {
    const sawBotBlock = Object.values(info.sources || {}).some(
      (s) => s && (s.playability === 'LOGIN_REQUIRED' || s.playability === 'UNPLAYABLE' || s.playability === 'ERROR')
    );
    const nextMeta = await checkNextHasTranscript(videoId);
    const resolvedTitle = nextMeta.title && info.title.startsWith('Video [') ? nextMeta.title : info.title;
    const resolvedChan = nextMeta.channel && info.channel === 'YouTube Creator' ? nextMeta.channel : info.channel;
    if (nextMeta.hasPanel || sawBotBlock) {
      return jsonResponse({
        success: false,
        error: 'YOUTUBE_BOT_BLOCKED',
        has_captions_on_youtube: Boolean(nextMeta.hasPanel),
        video_id: videoId,
        title: resolvedTitle,
        channel: resolvedChan,
        message: nextMeta.hasPanel
          ? `Captions exist on YouTube for "${resolvedTitle}", but YouTube temporarily challenged this server ("Sign in to confirm you're not a bot"). Please retry shortly.`
          : 'YouTube temporarily challenged this cloud server with a bot check before reading caption tracks. Please retry shortly.',
        sources: info.sources,
      });
    }
    return jsonResponse({
      success: false,
      error: 'NO_CAPTIONS_AVAILABLE',
      video_id: videoId,
      title: resolvedTitle,
      channel: resolvedChan,
      message: 'No captions or auto-generated transcript were found for this video on YouTube.',
      sources: info.sources,
    });
  }

  const normalized = [];
  const seenKeys = new Set();
  for (const tr of rawTracks) {
    const baseUrl = String(tr?.baseUrl || '').trim();
    const langCode = String(tr?.languageCode || '').trim();
    if (!baseUrl || !langCode) continue;
    const isAsr = String(tr?.kind || '').toLowerCase() === 'asr';
    const key = `${langCode}:${isAsr ? 'asr' : 'manual'}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    normalized.push({
      key,
      language_code: langCode,
      name: trackLabel(tr),
      is_auto_generated: isAsr,
      is_translatable: Boolean(tr?.isTranslatable),
      base_url: baseUrl,
    });
  }

  normalized.sort((a, b) => {
    if (a.is_auto_generated !== b.is_auto_generated) return a.is_auto_generated ? 1 : -1;
    if ((a.language_code === 'en') !== (b.language_code === 'en')) return a.language_code === 'en' ? -1 : 1;
    return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  });

  const publicTracks = normalized.map(({ base_url, ...rest }) => rest);

  if (action === 'tracks') {
    return jsonResponse({
      success: true,
      tracks_only: true,
      via: 'cloudflare-edge',
      video_id: videoId,
      title: info.title,
      channel: info.channel,
      duration_sec: info.durationSec,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      available_tracks: publicTracks,
      elapsed_sec: Math.round(((Date.now() - t0) / 1000) * 100) / 100,
    });
  }

  const reqLang = String(body?.language || '').trim().toLowerCase();
  let selected = null;
  if (reqLang) {
    selected =
      normalized.find((t) => t.key.toLowerCase() === reqLang) ||
      normalized.find((t) => t.language_code.toLowerCase() === reqLang) ||
      normalized.find((t) => t.language_code.split('-')[0].toLowerCase() === reqLang.split(/[-:]/)[0]);
  }
  if (!selected) {
    selected =
      normalized.find((t) => t.language_code.toLowerCase() === 'en' && !t.is_auto_generated) ||
      normalized.find((t) => t.language_code.toLowerCase().startsWith('en') && !t.is_auto_generated) ||
      normalized.find((t) => t.language_code.toLowerCase().startsWith('en')) ||
      normalized[0];
  }

  let targetUrl = selected.base_url;
  let appliedTlang = '';
  const reqTlang = String(body?.translate_to || '').trim();
  if (reqTlang && reqTlang.toLowerCase() !== selected.language_code.toLowerCase()) {
    const u = new URL(targetUrl);
    u.searchParams.set('tlang', reqTlang);
    targetUrl = u.toString();
    appliedTlang = reqTlang;
  }

  let segments = await fetchSegmentsForUrl(targetUrl, info.fetchUa);
  if (!segments.length && appliedTlang) {
    segments = await fetchSegmentsForUrl(selected.base_url, info.fetchUa);
    if (segments.length) appliedTlang = '';
  }

  if (!segments.length) {
    return jsonResponse({
      success: false,
      error: 'TRANSCRIPT_PARSE_EMPTY',
      video_id: videoId,
      title: info.title,
      channel: info.channel,
      message: 'Caption track was listed by YouTube, but returned empty transcript text.',
    });
  }

  const totalSegmentsAvailable = segments.length;
  const totalWordsAvailable = segments.reduce((acc, s) => acc + (s.text ? s.text.split(/\s+/).length : 0), 0);
  let hasMore = false;
  let lockedWords = 0;
  const maxWords = Number(body?.max_words || 0);
  if (maxWords > 0) {
    const accSegments = [];
    let accWords = 0;
    for (const seg of segments) {
      const segW = seg.text ? seg.text.split(/\s+/).length : 0;
      if (accSegments.length && accWords + segW > maxWords) {
        hasMore = true;
        break;
      }
      accSegments.push(seg);
      accWords += segW;
    }
    if (accSegments.length < segments.length) {
      hasMore = true;
      segments = accSegments;
      lockedWords = Math.max(0, totalWordsAvailable - accWords);
    }
  }

  const fullPlain = segments.map((s) => s.text).join(' ');
  const wordCount = fullPlain ? fullPlain.split(/\s+/).length : 0;
  const seenTl = new Set();
  const tLangsClean = [];
  for (const tl of info.translationLangs || []) {
    const lc = String(tl?.languageCode || '').trim();
    const ln = String(tl?.languageName?.simpleText || tl?.languageName?.runs?.map((r) => r?.text || '').join('') || lc).trim();
    if (lc && !seenTl.has(lc)) {
      seenTl.add(lc);
      tLangsClean.push({ language_code: lc, name: ln || lc });
    }
  }

  return jsonResponse({
    success: true,
    via: 'cloudflare-edge',
    video_id: videoId,
    title: info.title,
    channel: info.channel,
    duration_sec: info.durationSec,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    selected_track_key: selected.key,
    selected_language: selected.language_code,
    selected_language_name: selected.name,
    is_auto_generated: selected.is_auto_generated,
    translated_to: appliedTlang,
    available_tracks: publicTracks,
    translation_languages: tLangsClean,
    total_segments: segments.length,
    total_segments_available: totalSegmentsAvailable,
    word_count: wordCount,
    total_words_available: totalWordsAvailable,
    has_more: hasMore,
    locked_words: lockedWords,
    char_count: fullPlain.length,
    elapsed_sec: Math.round(((Date.now() - t0) / 1000) * 100) / 100,
    segments,
  });
}
