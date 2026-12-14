import {
  getClientIp,
  hashGuestSubject,
  jsonResponse,
  signRenderTicket,
} from '../../_shared/security.js';
import { resolveRequestIdentity } from '../../_shared/context.js';

function isAllowedOriginHeader(rawOrigin) {
  if (!rawOrigin || typeof rawOrigin !== 'string') return true;
  try {
    const u = new URL(rawOrigin);
    const host = (u.hostname || '').toLowerCase();
    return (
      host === 'tubemetrix.net' ||
      host === 'www.tubemetrix.net' ||
      host.endsWith('.tubemetrix.pages.dev') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

/**
 * Mints a short-lived `public` scope Render ticket for free public tools
 * (Channel Analytics /revenue, channel search, playlist URL expansion).
 * Strictly cannot access protected extraction endpoints (/fetch-chat, /fetch-comments, /analyze-stream, /channel-streams).
 */
export async function onRequestGet({ request, env }) {
  try {
    const origin = request.headers.get('Origin') || request.headers.get('Referer') || '';
    if (!isAllowedOriginHeader(origin)) {
      return jsonResponse({ ok: false, error: 'origin_denied' }, 403);
    }

    const secFetchSite = String(request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
    if (secFetchSite === 'cross-site') {
      return jsonResponse({ ok: false, error: 'cross_site_denied' }, 403);
    }

    const secret = (env?.TUBEMETRIX_INTERNAL_SECRET || '').trim();
    if (!secret) {
      return jsonResponse({ ok: true, renderToken: null, scope: 'public' });
    }

    let subjectUid = '';
    try {
      const { user, guestSubjectKey } = await resolveRequestIdentity(request, env);
      subjectUid = user?.id || guestSubjectKey || '';
    } catch {
      const ip = getClientIp(request);
      subjectUid = await hashGuestSubject(ip, env?.SESSION_SECRET || secret);
    }

    const renderToken = await signRenderTicket(
      {
        uid: subjectUid || 'public',
        scope: 'public',
        mode: 'public_analytics',
        maxItems: 200,
        ttlSec: 300,
      },
      secret
    );

    return jsonResponse({ ok: true, renderToken, scope: 'public', ttlSec: 300 });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Could not issue public token.' }, 500);
  }
}
