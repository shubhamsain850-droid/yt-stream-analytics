/* Shared TubeMetrix Blog Interactive Quota Indicator & Copy Helper */
(function () {
  'use strict';

  function injectQuotaIndicator() {
    var mini = document.querySelector('.blog-mini-tool');
    if (!mini) return;

    var bar = document.getElementById('blogLiveQuotaStatus');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'blogLiveQuotaStatus';
      bar.className = 'blog-quota-pillbar';
      mini.appendChild(bar);
    }

    var toolMode = (mini.getAttribute('data-quota-tool') || '').toLowerCase();
    var isTranscriptMini = toolMode === 'transcript';

    var auth = window.TubeMetrixAuth;
    if (!auth) {
      bar.innerHTML = isTranscriptMini
        ? '<span>⚡ <strong>15,000 Free Transcript Words/wk</strong> with Google Sign-In (all 7 formats).</span><a href="/youtube-transcript-downloader" class="blog-quota-cta">Open Tool →</a>'
        : '<span>⚡ <strong>15,000 Free Live Chats + 2,000 Free Comments/wk</strong> with Google Sign-In.</span><a href="/" class="blog-quota-cta">Open Tool →</a>';
      return;
    }

    if (!auth.isLoggedIn || !auth.isLoggedIn()) {
      bar.innerHTML = isTranscriptMini
        ? '<span>🔒 <strong>Sign in with Google</strong> for <strong>15,000 FREE Transcript Words/week</strong> (TXT, SRT, VTT, XLSX, CSV &amp; JSON) — or packs from ₹49 / $2.99.</span><button type="button" class="blog-quota-cta" onclick="TubeMetrixAuth.openAuthModal(\'Sign in for 15,000 free transcript words weekly\')">Sign in Free →</button>'
        : '<span>🔒 <strong>Sign in with Google</strong> for <strong>15,000 FREE live chats + 2,000 FREE comments/week</strong> (exact count deducted) — or lifetime packs from ₹49 / $2.99.</span><button type="button" class="blog-quota-cta" onclick="TubeMetrixAuth.openAuthModal(\'Sign in for 15,000 free live chats + 2,000 free comments weekly\')">Sign in Free →</button>';
      return;
    }

    var chatsLeft = auth.getFreeLiveChatsRemaining ? auth.getFreeLiveChatsRemaining() : 0;
    var commLeft = auth.getFreeCommentsRemaining ? auth.getFreeCommentsRemaining() : 0;
    var trLeft = auth.getFreeTranscriptWordsRemaining ? auth.getFreeTranscriptWordsRemaining() : 0;
    var cr = auth.getCreditsBalance ? auth.getCreditsBalance() : 0;

    if (isTranscriptMini) {
      if (trLeft > 0) {
        bar.innerHTML = '<span>✅ <strong>Transcript Pool Ready:</strong> ' + trLeft.toLocaleString() + '/15,000 words left this week. Credits: <strong>' + cr + ' CR</strong> (1 CR = 15k words).</span><button type="button" class="blog-quota-cta secondary" onclick="TubeMetrixAuth.openCreditsModal(\'1 Credit = 15,000 Transcript Words (never expire)\')">Top Up Credits</button>';
      } else if (cr > 0) {
        bar.innerHTML = '<span>💎 <strong>Account Ready:</strong> Weekly free pool used &bull; <strong>' + cr + ' CR Available</strong> (up to ' + (cr * 15000).toLocaleString() + ' transcript words).</span><button type="button" class="blog-quota-cta secondary" onclick="TubeMetrixAuth.openCreditsModal(\'Add more lifetime Credits from ₹49 / $2.99\')">Buy Credits</button>';
      } else {
        bar.innerHTML = '<span>🎟️ <strong>Weekly 15,000 transcript words used.</strong> Unlock 15k words/CR from ₹49 / $2.99.</span><button type="button" class="blog-quota-cta" onclick="TubeMetrixAuth.openCreditsModal(\'Unlock instant Credit packs starting at ₹49 / $2.99\')">Buy Credits →</button>';
      }
      return;
    }

    if (chatsLeft > 0 || commLeft > 0) {
      bar.innerHTML = '<span>✅ <strong>Free Pools Ready:</strong> ' + chatsLeft.toLocaleString() + '/15,000 chats &bull; ' + commLeft.toLocaleString() + '/2,000 comments left this week. Credits: <strong>' + cr + ' CR</strong>.</span><button type="button" class="blog-quota-cta secondary" onclick="TubeMetrixAuth.openCreditsModal(\'Credits never expire: 1 CR = 3,000 live chats or 1,000 comments\')">Top Up Credits</button>';
    } else if (cr > 0) {
      bar.innerHTML = '<span>💎 <strong>Account Ready:</strong> Weekly free pools used • <strong>' + cr + ' CR Available</strong> (never expire).</span><button type="button" class="blog-quota-cta secondary" onclick="TubeMetrixAuth.openCreditsModal(\'Add more lifetime Credits from ₹49 / $2.99\')">Buy Credits</button>';
    } else {
      bar.innerHTML = '<span>🎟️ <strong>Weekly free quota used.</strong> Unlock non-expiring Credit packs starting at ₹49 / $2.99 (zero subscriptions).</span><button type="button" class="blog-quota-cta" onclick="TubeMetrixAuth.openCreditsModal(\'Unlock instant Credit packs starting at ₹49 / $2.99\')">Buy Credits →</button>';
    }
  }

  function copyText(text, btn) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        markCopied(btn);
      }).catch(function () {
        fallbackCopy(text, btn);
      });
    } else {
      fallbackCopy(text, btn);
    }
  }

  function fallbackCopy(text, btn) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) { }
    document.body.removeChild(ta);
    markCopied(btn);
  }

  function markCopied(btn) {
    if (!btn) return;
    var orig = btn.getAttribute('data-orig-label') || btn.textContent;
    btn.setAttribute('data-orig-label', orig);
    btn.textContent = '✅ Copied!';
    setTimeout(function () {
      btn.textContent = orig;
    }, 1600);
  }

  function attachCopyButtons() {
    var boxes = document.querySelectorAll('.blog-prompt-box');
    boxes.forEach(function (box) {
      var existing = box.querySelector('.blog-copy-btn');
      var codeEl = box.querySelector('pre') || box.querySelector('code');
      var rawText = codeEl ? codeEl.innerText.replace(/^📋\s*Copy[^\n]*\n?/, '').trim() : box.innerText.trim();

      if (existing) {
        if (!existing.onclick && !existing.getAttribute('onclick')) {
          existing.addEventListener('click', function () {
            copyText(rawText, existing);
          });
        }
        return;
      }

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'blog-copy-btn';
      btn.textContent = '📋 Copy';
      btn.setAttribute('aria-label', 'Copy snippet');
      btn.addEventListener('click', function () {
        copyText(rawText, btn);
      });
      box.insertBefore(btn, box.firstChild);
    });
  }

  function syncBlogTheme() {
    var saved = localStorage.getItem('TubeMetrix_theme') || localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    if (saved === 'light') document.body.classList.add('light-mode');
    else document.body.classList.remove('light-mode');
    var icon = document.getElementById('themeIcon');
    var label = document.getElementById('themeText');
    if (icon) icon.textContent = saved === 'light' ? '🌙' : '☀️';
    if (label) label.textContent = saved === 'light' ? 'Dark' : 'Light';
  }

  function wireThemeButton() {
    syncBlogTheme();
    var btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') || 'dark';
      var next = cur === 'light' ? 'dark' : 'light';
      localStorage.setItem('TubeMetrix_theme', next);
      localStorage.setItem('theme', next);
      syncBlogTheme();
    });
  }

  window.refreshSingleQuotaBars = injectQuotaIndicator;
  window.addEventListener('tubemetrix:auth-updated', injectQuotaIndicator);

  document.addEventListener('DOMContentLoaded', function () {
    wireThemeButton();
    attachCopyButtons();
    injectQuotaIndicator();
    if (window.TubeMetrixAuth && window.TubeMetrixAuth.whenReady) {
      window.TubeMetrixAuth.whenReady().then(injectQuotaIndicator);
    }
  });
})();

