import {
  FREE_COMMENTS_WEEKLY,
  FREE_LIVE_CHATS_WEEKLY,
  FREE_WEEKLY_LIMIT,
  GUEST_LIFETIME_LIMIT,
  getWeekKeyUtc,
  jsonResponse,
} from '../../_shared/security.js';
import {
  buildQuotaSnapshot,
  consumeGuestLifetimeQuota,
  consumeMeteredQuota,
  consumeSubjectQuota,
  consumeUserCredits,
  resolveActiveUser,
} from '../../_shared/db.js';
import { resolveRequestIdentity } from '../../_shared/context.js';

export async function onRequestPost({ request, env }) {
  try {
    const { user, guestSubjectKey } = await resolveRequestIdentity(request, env);

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const rawMode = String(body?.mode || '').trim().toLowerCase();
    const requireProLegacy = Boolean(body?.requirePro);
    const mode =
      rawMode === 'channel' ||
      rawMode === 'batch' ||
      rawMode === 'comments' ||
      rawMode === 'live_chat' ||
      rawMode === 'comments_free' ||
      rawMode === 'single'
        ? rawMode
        : requireProLegacy
          ? 'channel'
          : 'single';

    const maxCap = mode === 'live_chat' || mode === 'comments_free' ? 50000 : 2000;
    const rawCount = Number(body?.count ?? 1);
    const count = Number.isFinite(rawCount) ? Math.max(0, Math.min(maxCap, Math.floor(rawCount))) : 1;
    const rawCredits = Number(body?.credits ?? Math.max(1, count));
    const creditsNeeded = Number.isFinite(rawCredits)
      ? Math.max(1, Math.min(2000, Math.floor(rawCredits)))
      : Math.max(1, count || 1);
    const checkOnly = Boolean(body?.checkOnly);
    const forceCredits = Boolean(body?.forceCredits);

    // ── Metered Free Weekly Pools: 15,000 Live Chats/wk & 2,000 Comments/wk ──
    if (mode === 'live_chat' || mode === 'comments_free') {
      const weekKey = getWeekKeyUtc();
      const isLiveChat = mode === 'live_chat';
      const subjectPrefix = isLiveChat ? 'user_chats' : 'user_comments';
      const weeklyLimit = isLiveChat ? FREE_LIVE_CHATS_WEEKLY : FREE_COMMENTS_WEEKLY;

      if (!user) {
        const quota = await buildQuotaSnapshot(env.DB, null, guestSubjectKey);
        return jsonResponse(
          {
            allowed: false,
            reason: 'auth_required',
            mode,
            creditsNeeded,
            user: null,
            quota,
            message: isLiveChat
              ? 'Sign in with Google for 15,000 free live chats per week.'
              : 'Sign in with Google for 2,000 free video, Shorts & Community Post comments per week.',
          },
          403
        );
      }

      const quotaBefore = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
      const freeRem = isLiveChat ? quotaBefore.chatsRemaining : quotaBefore.commentsRemaining;

      if (checkOnly) {
        if (freeRem > 0 && !forceCredits) {
          return jsonResponse({
            allowed: true,
            reason: 'free',
            mode,
            freeRemaining: freeRem,
            creditsDeducted: 0,
            user,
            quota: quotaBefore,
          });
        }
        if (user.creditsBalance >= creditsNeeded) {
          return jsonResponse({
            allowed: true,
            reason: 'credits_preview',
            mode,
            freeExhausted: true,
            freeRemaining: freeRem,
            creditsNeeded,
            creditsDeducted: 0,
            user,
            quota: quotaBefore,
          });
        }
        return jsonResponse(
          {
            allowed: false,
            reason: 'credits_required',
            mode,
            freeExhausted: true,
            freeRemaining: freeRem,
            creditsNeeded,
            creditsBalance: user.creditsBalance,
            user,
            quota: quotaBefore,
          },
          403
        );
      }

      if (freeRem > 0 && !forceCredits) {
        const meteredRes = await consumeMeteredQuota(
          env.DB,
          `${subjectPrefix}:${user.id}`,
          weekKey,
          count,
          weeklyLimit
        );
        const quotaAfter = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
        return jsonResponse({
          allowed: true,
          reason: 'free',
          mode,
          itemsDeducted: meteredRes.consumed,
          creditsDeducted: 0,
          user,
          quota: quotaAfter,
        });
      }

      const creditRes = await consumeUserCredits(env.DB, user.id, creditsNeeded, {
        reason: isLiveChat ? 'live_chat_after_free' : 'comments_after_free',
        meta: { count, creditsNeeded },
      });
      const refreshedUser = await resolveActiveUser(env.DB, user.id);
      const quotaAfter = await buildQuotaSnapshot(env.DB, refreshedUser, guestSubjectKey);

      if (!creditRes.allowed) {
        return jsonResponse(
          {
            allowed: false,
            reason: 'credits_required',
            mode,
            freeExhausted: true,
            creditsNeeded,
            creditsBalance: creditRes.balance,
            user: refreshedUser,
            quota: quotaAfter,
          },
          403
        );
      }

      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode,
        creditsDeducted: creditRes.deducted,
        user: refreshedUser,
        quota: quotaAfter,
      });
    }

    // ── Mode B/C/High-Volume Comments: Credits-Only, ZERO Weekly Free ──
    if (mode === 'channel' || mode === 'batch' || mode === 'comments') {
      if (!user) {
        const quota = await buildQuotaSnapshot(env.DB, null, guestSubjectKey);
        return jsonResponse(
          {
            allowed: false,
            reason: 'auth_required',
            mode,
            creditsNeeded,
            user: null,
            quota,
            message: 'Sign in with Google and use Credits for Bulk & High-Volume modes.',
          },
          403
        );
      }

      if (checkOnly) {
        const quota = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
        if (user.creditsBalance < creditsNeeded) {
          return jsonResponse(
            {
              allowed: false,
              reason: 'credits_required',
              mode,
              creditsNeeded,
              creditsBalance: user.creditsBalance,
              user,
              quota,
              message: `Need ${creditsNeeded} credit(s) (balance: ${user.creditsBalance}).`,
            },
            403
          );
        }
        return jsonResponse({
          allowed: true,
          reason: 'credits_preview',
          mode,
          creditsNeeded,
          creditsDeducted: 0,
          user,
          quota,
        });
      }

      const deductRes = await consumeUserCredits(env.DB, user.id, creditsNeeded, {
        reason:
          mode === 'channel'
            ? 'channel_date_range'
            : mode === 'comments'
              ? 'video_comments_base'
              : 'custom_url_batch',
        meta: { count, creditsNeeded },
      });

      const refreshedUser = await resolveActiveUser(env.DB, user.id);
      const quota = await buildQuotaSnapshot(env.DB, refreshedUser, guestSubjectKey);

      if (!deductRes.allowed) {
        return jsonResponse(
          {
            allowed: false,
            reason: 'credits_required',
            mode,
            creditsNeeded,
            creditsBalance: deductRes.balance,
            user: refreshedUser,
            quota,
          },
          403
        );
      }

      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode,
        creditsDeducted: deductRes.deducted,
        user: refreshedUser,
        quota,
      });
    }

    // ── Mode A/D: Single Stream / Single Video Comments ──
    // Multi-credit single video downloads (e.g. >1,000 comments -> 2+ credits) always use Credits.
    const isLoggedIn = Boolean(user);
    if (creditsNeeded > 1) {
      if (!user) {
        const quota = await buildQuotaSnapshot(env.DB, null, guestSubjectKey);
        return jsonResponse(
          {
            allowed: false,
            reason: 'auth_required',
            mode: 'single',
            creditsNeeded,
            user: null,
            quota,
          },
          403
        );
      }
      if (checkOnly) {
        const quota = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
        if (user.creditsBalance < creditsNeeded) {
          return jsonResponse(
            {
              allowed: false,
              reason: 'credits_required',
              mode: 'single',
              creditsNeeded,
              creditsBalance: user.creditsBalance,
              user,
              quota,
            },
            403
          );
        }
        return jsonResponse({
          allowed: true,
          reason: 'credits_preview',
          mode: 'single',
          creditsNeeded,
          creditsDeducted: 0,
          user,
          quota,
        });
      }
      const deductRes = await consumeUserCredits(env.DB, user.id, creditsNeeded, {
        reason: 'single_high_volume',
        meta: { count, creditsNeeded },
      });
      const refreshedUser = await resolveActiveUser(env.DB, user.id);
      const quota = await buildQuotaSnapshot(env.DB, refreshedUser, guestSubjectKey);
      if (!deductRes.allowed) {
        return jsonResponse(
          {
            allowed: false,
            reason: 'credits_required',
            mode: 'single',
            creditsNeeded,
            creditsBalance: deductRes.balance,
            user: refreshedUser,
            quota,
          },
          403
        );
      }
      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode: 'single',
        creditsDeducted: deductRes.deducted,
        user: refreshedUser,
        quota,
      });
    }

    // Standard single stream: 3/wk Free for Signed-In Google accounts (0 free for unauthenticated guests)
    const weekKey = getWeekKeyUtc();
    const runCount = Math.max(1, count || 1);

    if (!isLoggedIn && GUEST_LIFETIME_LIMIT <= 0) {
      const quota = await buildQuotaSnapshot(env.DB, null, guestSubjectKey);
      return jsonResponse(
        {
          allowed: false,
          reason: 'auth_required',
          mode: 'single',
          creditsNeeded: 1,
          creditsBalance: 0,
          user: null,
          quota,
          message: 'Sign in with Google to unlock 15,000 free live chats, 2,000 comments, and 3 stream audits every week.',
        },
        403
      );
    }

    if (checkOnly) {
      const quota = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
      const hasFree = quota.remaining >= runCount;
      const hasCredits = isLoggedIn && user.creditsBalance >= creditsNeeded;
      if (!hasFree && !hasCredits) {
        return jsonResponse(
          {
            allowed: false,
            reason: isLoggedIn ? 'credits_required' : 'guest_limit',
            mode: 'single',
            freeExhausted: true,
            creditsNeeded: 1,
            creditsBalance: user?.creditsBalance || 0,
            user,
            quota,
          },
          403
        );
      }
      return jsonResponse({
        allowed: true,
        reason: hasFree ? (isLoggedIn ? 'free' : 'guest') : 'credits_preview',
        mode: 'single',
        creditsDeducted: 0,
        user,
        quota,
      });
    }

    const freeResult = isLoggedIn
      ? await consumeSubjectQuota(env.DB, `user:${user.id}`, weekKey, runCount, FREE_WEEKLY_LIMIT)
      : await consumeGuestLifetimeQuota(env.DB, guestSubjectKey, runCount, GUEST_LIFETIME_LIMIT);
    const freeQuota = {
      period: isLoggedIn ? 'weekly' : 'lifetime',
      week: weekKey,
      guestUsed: isLoggedIn ? 0 : freeResult.used,
      userUsed: isLoggedIn ? freeResult.used : 0,
      guestLimit: GUEST_LIFETIME_LIMIT,
      freeLimit: FREE_WEEKLY_LIMIT,
      remaining: freeResult.remaining,
    };

    if (freeResult.allowed) {
      return jsonResponse({
        allowed: true,
        reason: isLoggedIn ? 'free' : 'guest',
        mode: 'single',
        creditsDeducted: 0,
        user,
        quota: freeQuota,
      });
    }

    // Weekly free allowance exhausted -> Guest must sign in; Signed-in falls back to Credits
    if (!isLoggedIn) {
      return jsonResponse(
        {
          allowed: false,
          reason: 'guest_limit',
          mode: 'single',
          user: null,
          quota: freeQuota,
          requested: runCount,
        },
        403
      );
    }

    const creditRes = await consumeUserCredits(env.DB, user.id, 1, {
      reason: 'single_after_weekly_free',
      meta: { weekKey },
    });
    const refreshedUser = await resolveActiveUser(env.DB, user.id);

    if (!creditRes.allowed) {
      return jsonResponse(
        {
          allowed: false,
          reason: 'credits_required',
          mode: 'single',
          freeExhausted: true,
          creditsNeeded: 1,
          creditsBalance: creditRes.balance,
          user: refreshedUser,
          quota: freeQuota,
        },
        403
      );
    }

    return jsonResponse({
      allowed: true,
      reason: 'credits',
      mode: 'single',
      creditsDeducted: creditRes.deducted,
      user: refreshedUser,
      quota: freeQuota,
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Quota verification failed.' }, 500);
  }
}
