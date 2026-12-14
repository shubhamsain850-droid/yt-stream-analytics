import { jsonResponse, signRenderTicket } from '../../_shared/security.js';
import {
  buildQuotaSnapshot,
  consumeUserCredits,
  resolveActiveUser,
} from '../../_shared/db.js';
import { CREDIT_UNIT_MESSAGES } from '../../_shared/dodo.js';
import { resolveRequestIdentity } from '../../_shared/context.js';

/**
 * Post-stream credit settlement for credit-paid chat exports exceeding 1,000 messages.
 * Strictly skipped for weekly free runs on client and requires authenticated session.
 */
export async function onRequestPost({ request, env }) {
  try {
    const { user, guestSubjectKey } = await resolveRequestIdentity(request, env);
    if (!user) {
      return jsonResponse({ error: 'auth_required' }, 401);
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body.' }, 400);
    }

    const mode = body?.mode === 'unlock' ? 'unlock' : 'volume';
    const kind = body?.kind === 'comments' ? 'comments' : body?.kind === 'transcript' ? 'transcript' : 'chats';
    const unitSize = kind === 'transcript' ? 15000 : (kind === 'comments' ? 1000 : CREDIT_UNIT_MESSAGES);
    const totalMessages = Math.max(0, Math.floor(Number(body?.totalMessages || 0)));
    const unlockedCount = Math.max(0, Math.floor(Number(body?.unlockedCount || 0)));
    const streamId = typeof body?.streamId === 'string' ? body.streamId.slice(0, 32) : '';

    let targetCredits = 0;
    if (mode === 'unlock') {
      const requested = Math.max(0, Math.floor(Number(body?.creditsNeeded || 0)));
      const remainingMessages = Math.max(0, totalMessages - unlockedCount);
      const maxForRemaining = totalMessages > 0
        ? Math.ceil(remainingMessages / unitSize)
        : requested;
      targetCredits = Math.min(2000, Math.max(0, Math.min(requested, maxForRemaining)));
    } else {
      // Option 1 Flat Pricing: 1 Credit = 1 Full Stream Audit (Unlimited Super Chats & Jewels)
      targetCredits = 0;
    }

    if (targetCredits === 0) {
      const quota = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
      const secret = (env?.TUBEMETRIX_INTERNAL_SECRET || '').trim();
      const renderToken = secret
        ? await signRenderTicket(
            {
              uid: user.id,
              scope: 'extract',
              mode: kind === 'transcript' ? 'transcript' : (kind === 'comments' ? 'comments' : 'live_chat'),
              maxItems: Math.min(kind === 'transcript' ? 300000 : 100000, Math.max(unitSize, (user.creditsBalance || 0) * unitSize)),
              ttlSec: 600,
            },
            secret
          )
        : null;
      return jsonResponse({
        ok: true,
        mode,
        deducted: 0,
        requiredExtraCredits: 0,
        shortfall: 0,
        addedMessageAllowance: 0,
        creditsRemaining: user.creditsBalance || 0,
        user,
        quota,
        renderToken,
      });
    }

    const deductRes = await consumeUserCredits(env.DB, user.id, targetCredits, {
      reason: mode === 'unlock' ? 'chat_unlock_remaining' : 'chat_volume_settlement',
      clampToBalance: true,
      meta: { mode, streamId, totalMessages, unlockedCount, targetCredits },
    });

    const refreshedUser = await resolveActiveUser(env.DB, user.id);
    const quota = await buildQuotaSnapshot(env.DB, refreshedUser, guestSubjectKey);
    const secret = (env?.TUBEMETRIX_INTERNAL_SECRET || '').trim();
    const renderToken = secret
      ? await signRenderTicket(
          {
            uid: user.id,
            scope: 'extract',
            mode: kind === 'transcript' ? 'transcript' : (kind === 'comments' ? 'comments' : 'live_chat'),
            maxItems: Math.min(
              kind === 'transcript' ? 300000 : 100000,
              Math.max(unitSize, deductRes.deducted * unitSize, (refreshedUser?.creditsBalance || 0) * unitSize)
            ),
            ttlSec: 600,
          },
          secret
        )
      : null;

    return jsonResponse({
      ok: true,
      mode,
      deducted: deductRes.deducted,
      requiredExtraCredits: targetCredits,
      shortfall: Math.max(0, targetCredits - deductRes.deducted),
      addedMessageAllowance: deductRes.deducted * unitSize,
      creditsRemaining: refreshedUser?.creditsBalance ?? deductRes.balance,
      user: refreshedUser,
      quota,
      renderToken,
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Credit settlement failed.' }, 500);
  }
}

