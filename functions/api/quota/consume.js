import {
  FREE_COMMENTS_WEEKLY,
  FREE_LIVE_CHATS_WEEKLY,
  FREE_TRANSCRIPT_WORDS_WEEKLY,
  FREE_WEEKLY_LIMIT,
  GUEST_LIFETIME_LIMIT,
  TRANSCRIPT_WORDS_PER_CREDIT,
  getWeekKeyUtc,
  jsonResponse,
  signRenderTicket,
} from '../../_shared/security.js';

async function mintExtractTicket(env, { uid, mode, maxItems }) {
  const secret = (env?.TUBEMETRIX_INTERNAL_SECRET || '').trim();
  if (!secret) return null;
  return signRenderTicket(
    {
      uid,
      scope: 'extract',
      mode,
      maxItems,
      ttlSec: 600,
    },
    secret
  );
}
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
      rawMode === 'transcript' ||
      rawMode === 'single'
        ? rawMode
        : requireProLegacy
          ? 'channel'
          : 'single';

    const maxCap = mode === 'transcript'
      ? 300000
      : (mode === 'live_chat' || mode === 'comments_free' ? 50000 : 2000);
    const rawCount = Number(body?.count ?? 1);
    const count = Number.isFinite(rawCount) ? Math.max(0, Math.min(maxCap, Math.floor(rawCount))) : 1;
    const rawCredits = Number(body?.credits ?? Math.max(1, count));
    const creditsNeeded = Number.isFinite(rawCredits)
      ? Math.max(1, Math.min(2000, Math.floor(rawCredits)))
      : Math.max(1, count || 1);
    const checkOnly = Boolean(body?.checkOnly);
    const forceCredits = Boolean(body?.forceCredits);

    // ── Metered Free Weekly Pools: 15k Live Chats/wk • 2k Comments/wk • 15k Transcript Words/wk ──
    const POOL_CFG = {
      live_chat: {
        prefix: 'user_chats',
        weeklyLimit: FREE_LIVE_CHATS_WEEKLY,
        unitSize: 3000,
        maxFreeChunk: 10000,
        maxPaidCap: 100000,
        creditReason: 'live_chat_after_free',
        quotaField: 'chatsRemaining',
        authMsg: 'Sign in with Google for 15,000 free live chats per week.',
      },
      comments_free: {
        prefix: 'user_comments',
        weeklyLimit: FREE_COMMENTS_WEEKLY,
        unitSize: 1000,
        maxFreeChunk: FREE_COMMENTS_WEEKLY,
        maxPaidCap: 100000,
        creditReason: 'comments_after_free',
        quotaField: 'commentsRemaining',
        authMsg: 'Sign in with Google for 2,000 free video, Shorts & Community Post comments per week.',
      },
      transcript: {
        prefix: 'user_transcripts',
        weeklyLimit: FREE_TRANSCRIPT_WORDS_WEEKLY,
        unitSize: TRANSCRIPT_WORDS_PER_CREDIT,
        maxFreeChunk: FREE_TRANSCRIPT_WORDS_WEEKLY,
        maxPaidCap: 300000,
        creditReason: 'transcript_words_after_free',
        quotaField: 'transcriptRemaining',
        authMsg: 'Sign in with Google for 15,000 free transcript words per week.',
      },
    };

    if (POOL_CFG[mode]) {
      const cfg = POOL_CFG[mode];
      const weekKey = getWeekKeyUtc();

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
            message: cfg.authMsg,
          },
          403
        );
      }

      const quotaBefore = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
      const freeRem = Number(quotaBefore[cfg.quotaField] || 0);

      if (checkOnly) {
        if (freeRem > 0 && !forceCredits) {
          const maxFreeChunk = Math.min(cfg.maxFreeChunk, freeRem);
          const renderToken = await mintExtractTicket(env, {
            uid: user.id,
            mode,
            maxItems: maxFreeChunk,
          });
          return jsonResponse({
            allowed: true,
            reason: 'free',
            mode,
            freeRemaining: freeRem,
            creditsDeducted: 0,
            user,
            quota: quotaBefore,
            renderToken,
          });
        }
        if (user.creditsBalance >= creditsNeeded) {
          const maxPaidSlice = Math.min(cfg.maxPaidCap, Math.max(cfg.unitSize, user.creditsBalance * cfg.unitSize));
          const renderToken = await mintExtractTicket(env, {
            uid: user.id,
            mode,
            maxItems: maxPaidSlice,
          });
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
            renderToken,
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
          `${cfg.prefix}:${user.id}`,
          weekKey,
          count,
          cfg.weeklyLimit
        );
        const quotaAfter = await buildQuotaSnapshot(env.DB, user, guestSubjectKey);
        const remAfter = Number(quotaAfter[cfg.quotaField] || 0);
        const maxNext = remAfter > 0
          ? Math.min(cfg.maxFreeChunk, remAfter)
          : Math.min(cfg.maxPaidCap, Math.max(1, (user.creditsBalance || 0) * cfg.unitSize));
        const renderToken = await mintExtractTicket(env, {
          uid: user.id,
          mode,
          maxItems: maxNext,
        });
        return jsonResponse({
          allowed: true,
          reason: 'free',
          mode,
          itemsDeducted: meteredRes.consumed,
          creditsDeducted: 0,
          user,
          quota: quotaAfter,
          renderToken,
        });
      }

      const creditRes = await consumeUserCredits(env.DB, user.id, creditsNeeded, {
        reason: cfg.creditReason,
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

      const renderToken = await mintExtractTicket(env, {
        uid: user.id,
        mode,
        maxItems: Math.min(cfg.maxPaidCap, Math.max(cfg.unitSize, (refreshedUser?.creditsBalance || creditsNeeded) * cfg.unitSize)),
      });
      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode,
        creditsDeducted: creditRes.deducted,
        user: refreshedUser,
        quota: quotaAfter,
        renderToken,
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
        const renderToken = await mintExtractTicket(env, {
          uid: user.id,
          mode,
          maxItems: mode === 'comments'
            ? Math.min(100000, Math.max(1000, (user.creditsBalance || 1) * 1000))
            : 50000,
        });
        return jsonResponse({
          allowed: true,
          reason: 'credits_preview',
          mode,
          creditsNeeded,
          creditsDeducted: 0,
          user,
          quota,
          renderToken,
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

      const renderToken = await mintExtractTicket(env, {
        uid: user.id,
        mode,
        maxItems: mode === 'comments'
          ? Math.min(100000, Math.max(1000, creditsNeeded * 1000, (refreshedUser?.creditsBalance || 0) * 1000))
          : 50000,
      });
      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode,
        creditsDeducted: deductRes.deducted,
        user: refreshedUser,
        quota,
        renderToken,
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
        const renderToken = await mintExtractTicket(env, {
          uid: user.id,
          mode: 'single',
          maxItems: 100000,
        });
        return jsonResponse({
          allowed: true,
          reason: 'credits_preview',
          mode: 'single',
          creditsNeeded,
          creditsDeducted: 0,
          user,
          quota,
          renderToken,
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
      const renderToken = await mintExtractTicket(env, {
        uid: user.id,
        mode: 'single',
        maxItems: 100000,
      });
      return jsonResponse({
        allowed: true,
        reason: 'credits',
        mode: 'single',
        creditsDeducted: deductRes.deducted,
        user: refreshedUser,
        quota,
        renderToken,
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
      const renderToken = await mintExtractTicket(env, {
        uid: user?.id || guestSubjectKey,
        mode: 'single',
        maxItems: 100000,
      });
      return jsonResponse({
        allowed: true,
        reason: hasFree ? (isLoggedIn ? 'free' : 'guest') : 'credits_preview',
        mode: 'single',
        creditsDeducted: 0,
        user,
        quota,
        renderToken,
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
      const renderToken = await mintExtractTicket(env, {
        uid: user?.id || guestSubjectKey,
        mode: 'single',
        maxItems: 100000,
      });
      return jsonResponse({
        allowed: true,
        reason: isLoggedIn ? 'free' : 'guest',
        mode: 'single',
        creditsDeducted: 0,
        user,
        quota: freeQuota,
        renderToken,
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

    const renderToken = await mintExtractTicket(env, {
      uid: user.id,
      mode: 'single',
      maxItems: 100000,
    });
    return jsonResponse({
      allowed: true,
      reason: 'credits',
      mode: 'single',
      creditsDeducted: creditRes.deducted,
      user: refreshedUser,
      quota: freeQuota,
      renderToken,
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Quota verification failed.' }, 500);
  }
}
