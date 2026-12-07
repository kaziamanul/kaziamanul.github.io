/**
 * Kazi Aman – Mobile Games & Apps
 * Shared UI Controller: theme toggle, mobile nav, biome switcher,
 * ambient hero horizons, catalog filter, email copy, lightbox, secret toggle.
 */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var onBiomeChangeCallbacks = [];

  /* ----------------------------------------------------------------------
   * 1. Theme Persistence (Dark Zen / Light Mist)
   * ---------------------------------------------------------------------- */
  function initThemeToggle() {
    var root = document.documentElement;
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;

    var labelEl = btn.querySelector('[data-theme-label]');

    function syncButton(theme) {
      var isLight = theme === 'light';
      btn.setAttribute('aria-pressed', String(isLight));
      btn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
      if (labelEl) {
        labelEl.textContent = isLight ? 'Light' : 'Dark';
      }
    }

    syncButton(root.getAttribute('data-theme') || 'dark');

    btn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      var next = current === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('kazi-theme', next);
      } catch (e) {}
      syncButton(next);
      for (var i = 0; i < onBiomeChangeCallbacks.length; i++) {
        onBiomeChangeCallbacks[i]();
      }
    });
  }

  /* ----------------------------------------------------------------------
   * 2. Mobile Navigation Disclosure
   * ---------------------------------------------------------------------- */
  function initMobileMenu() {
    var toggle = document.getElementById('menu-toggle');
    var nav = document.getElementById('primary-nav');
    if (!toggle || !nav) return;

    function setOpen(isOpen) {
      nav.setAttribute('data-open', String(isOpen));
      toggle.setAttribute('aria-expanded', String(isOpen));
    }

    toggle.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      setOpen(!open);
    });

    nav.addEventListener('click', function (e) {
      if (e.target && e.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.getAttribute('data-open') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ----------------------------------------------------------------------
   * 3. Biome Switcher (Node Router page)
   * ---------------------------------------------------------------------- */
  function initBiomeSwitcher() {
    var buttons = document.querySelectorAll('[data-biome-choice]');
    if (!buttons.length) return;

    var root = document.documentElement;

    function syncButtons(biome) {
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        var match = b.getAttribute('data-biome-choice') === biome;
        b.setAttribute('aria-pressed', String(match));
      }
    }

    syncButtons(root.getAttribute('data-biome') || 'kyoto');

    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function (e) {
        var choice = e.currentTarget.getAttribute('data-biome-choice');
        if (!choice) return;
        root.setAttribute('data-biome', choice);
        try {
          localStorage.setItem('nr-biome', choice);
        } catch (err) {}
        syncButtons(choice);
        for (var j = 0; j < onBiomeChangeCallbacks.length; j++) {
          onBiomeChangeCallbacks[j]();
        }
      });
    }
  }

  /* ----------------------------------------------------------------------
   * 4. Studio Catalog Sync & Category Filtering (index.html)
   * ---------------------------------------------------------------------- */
  function initStudioCatalog() {
    var grid = document.getElementById('apps-grid');
    if (!grid) return;

    var data = window.KAZI_STUDIO_DATA;
    var workshopCard = document.getElementById('workshop-card');
    var emptyMsg = document.getElementById('empty-filter-msg');

    if (data && Array.isArray(data.apps)) {
      for (var i = 0; i < data.apps.length; i++) {
        var app = data.apps[i];
        if (!app || !app.id) continue;
        if (grid.querySelector('[data-app-id="' + app.id + '"]')) {
          continue;
        }
        var card = buildAppCard(app);
        if (workshopCard) {
          grid.insertBefore(card, workshopCard);
        } else {
          grid.appendChild(card);
        }
      }
    }

    var cards = grid.querySelectorAll('[data-app-type]');
    var counts = { all: cards.length, game: 0, app: 0 };
    for (var c = 0; c < cards.length; c++) {
      var type = cards[c].getAttribute('data-app-type');
      if (type === 'game') counts.game++;
      if (type === 'app') counts.app++;
    }

    setText('[data-count-all]', counts.all);
    setText('[data-count-game]', counts.game);
    setText('[data-count-app]', counts.app);

    var filterBtns = document.querySelectorAll('[data-filter]');
    for (var f = 0; f < filterBtns.length; f++) {
      filterBtns[f].addEventListener('click', function (e) {
        var filter = e.currentTarget.getAttribute('data-filter') || 'all';
        for (var k = 0; k < filterBtns.length; k++) {
          filterBtns[k].setAttribute('aria-pressed', String(filterBtns[k] === e.currentTarget));
        }

        var visibleCount = 0;
        for (var m = 0; m < cards.length; m++) {
          var cardType = cards[m].getAttribute('data-app-type');
          var show = filter === 'all' || cardType === filter;
          cards[m].hidden = !show;
          if (show) visibleCount++;
        }

        if (workshopCard) {
          workshopCard.hidden = filter === 'game';
        }
        if (emptyMsg) {
          emptyMsg.hidden = visibleCount > 0;
        }
      });
    }
  }

  function setText(selector, value) {
    var el = document.querySelector(selector);
    if (el) el.textContent = String(value);
  }

  function buildAppCard(app) {
    var article = document.createElement('article');
    article.className = 'glass-card glass-card-interactive app-card';
    article.setAttribute('data-app-id', app.id);
    article.setAttribute('data-app-type', app.type || 'app');

    var media = document.createElement('div');
    media.className = 'app-card-media';
    var banner = document.createElement('img');
    banner.src = app.banner || './assets/images/node-router/key-art.jpg';
    banner.alt = (app.title || 'App') + ' banner';
    banner.width = 1024;
    banner.height = 495;
    banner.loading = 'lazy';
    media.appendChild(banner);
    article.appendChild(media);

    var body = document.createElement('div');
    body.className = 'app-card-body';

    var header = document.createElement('div');
    header.className = 'app-card-header';
    var icon = document.createElement('img');
    icon.className = 'app-card-icon';
    icon.src = app.icon || './assets/images/studio-mark.svg';
    icon.alt = (app.title || 'App') + ' icon';
    icon.width = 56;
    icon.height = 56;
    icon.loading = 'lazy';
    header.appendChild(icon);

    var titleBlock = document.createElement('div');
    var status = document.createElement('span');
    status.className = app.status === 'live' ? 'status-pill status-pill-live' : 'status-pill';
    status.style.marginBottom = '6px';
    status.textContent = app.statusLabel || 'In Development';
    titleBlock.appendChild(status);

    var title = document.createElement('h3');
    title.className = 'app-card-title';
    title.textContent = app.title || '';
    titleBlock.appendChild(title);

    var sub = document.createElement('p');
    sub.className = 'app-card-subtitle';
    sub.textContent = (app.subtitle || '') + (app.version ? ' \u2022 ' + app.version : '');
    titleBlock.appendChild(sub);

    header.appendChild(titleBlock);
    body.appendChild(header);

    var summary = document.createElement('p');
    summary.className = 'app-card-summary';
    summary.textContent = app.summary || '';
    body.appendChild(summary);

    if (Array.isArray(app.tags) && app.tags.length) {
      var tags = document.createElement('div');
      tags.className = 'tag-list';
      for (var t = 0; t < app.tags.length; t++) {
        var tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = app.tags[t];
        tags.appendChild(tag);
      }
      body.appendChild(tags);
    }

    var footer = document.createElement('div');
    footer.className = 'app-card-footer';
    var primaryLink = document.createElement('a');
    primaryLink.className = 'btn btn-primary btn-sm';
    primaryLink.href = app.pageUrl || '#';
    primaryLink.textContent = 'Explore ' + (app.title || 'App');
    footer.appendChild(primaryLink);

    if (app.privacyUrl) {
      var privacyLink = document.createElement('a');
      privacyLink.className = 'btn btn-ghost btn-sm';
      privacyLink.href = app.privacyUrl;
      privacyLink.textContent = 'Privacy Policy';
      footer.appendChild(privacyLink);
    }

    body.appendChild(footer);
    article.appendChild(body);
    return article;
  }

  /* ----------------------------------------------------------------------
   * 5. Copy Support Email Helper
   * ---------------------------------------------------------------------- */
  function initCopyEmail() {
    var btns = document.querySelectorAll('[data-copy-email]');
    var statusEl = document.querySelector('[data-copy-status]');
    if (!btns.length) return;

    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function (e) {
        var email = e.currentTarget.getAttribute('data-copy-email');
        if (!email) return;

        function announce(text) {
          if (statusEl) {
            statusEl.textContent = text;
            window.setTimeout(function () {
              statusEl.textContent = '';
            }, 3500);
          }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(
            function () {
              announce('Copied ' + email + ' to clipboard.');
            },
            function () {
              announce('Email: ' + email);
            }
          );
        } else {
          announce('Email: ' + email);
        }
      });
    }
  }

  /* ----------------------------------------------------------------------
   * 6. Native <dialog> Screenshot Lightbox
   * ---------------------------------------------------------------------- */
  function initLightbox() {
    var dialog = document.getElementById('media-lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-src]'));
    if (!triggers.length) return;

    var imgEl = document.getElementById('lightbox-img');
    var captionEl = document.getElementById('lightbox-caption');
    var counterEl = document.getElementById('lightbox-counter');
    var prevBtn = document.getElementById('lightbox-prev');
    var nextBtn = document.getElementById('lightbox-next');
    var closeBtn = document.getElementById('lightbox-close');
    var activeIndex = 0;
    var lastTrigger = null;

    function showIndex(idx) {
      activeIndex = (idx + triggers.length) % triggers.length;
      var item = triggers[activeIndex];
      var src = item.getAttribute('data-lightbox-src');
      var caption = item.getAttribute('data-lightbox-caption') || '';
      var thumb = item.querySelector('img');

      imgEl.src = src;
      imgEl.alt = thumb && thumb.alt ? thumb.alt : caption;
      if (thumb && thumb.getAttribute('width') && thumb.getAttribute('height')) {
        imgEl.width = parseInt(thumb.getAttribute('width'), 10);
        imgEl.height = parseInt(thumb.getAttribute('height'), 10);
      }
      captionEl.textContent = caption;
      counterEl.textContent = String(activeIndex + 1) + ' / ' + String(triggers.length);
    }

    for (var i = 0; i < triggers.length; i++) {
      (function (index) {
        triggers[index].addEventListener('click', function () {
          lastTrigger = triggers[index];
          showIndex(index);
          dialog.showModal();
        });
      })(i);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        showIndex(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        showIndex(activeIndex + 1);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        dialog.close();
      });
    }

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) {
        dialog.close();
      }
    });

    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showIndex(activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showIndex(activeIndex + 1);
      }
    });

    dialog.addEventListener('close', function () {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  /* ----------------------------------------------------------------------
   * 7. Hidden Achievement Spoiler Toggle
   * ---------------------------------------------------------------------- */
  function initSecretAchievement() {
    var card = document.getElementById('secret-achievement');
    var btn = document.getElementById('reveal-secret-btn');
    if (!card || !btn) return;

    var titleEl = card.querySelector('[data-secret-title]');
    var descEl = card.querySelector('[data-secret-desc]');

    btn.addEventListener('click', function () {
      var revealed = card.getAttribute('data-revealed') === 'true';
      var next = !revealed;
      card.setAttribute('data-revealed', String(next));
      btn.setAttribute('aria-expanded', String(next));
      if (next) {
        titleEl.textContent = 'Pure Clarity';
        descEl.textContent = 'Solve a Peak puzzle with 3 stars and zero hints.';
        btn.textContent = 'Hide Secret';
      } else {
        titleEl.textContent = 'Secret Achievement';
        descEl.textContent = 'Hidden milestone \u2014 reveal to inspect unlock criteria.';
        btn.textContent = 'Reveal Secret';
      }
    });
  }

  /* ----------------------------------------------------------------------
   * 8. Ambient Studio Constellation & Living Biome Horizon Canvases
   * ---------------------------------------------------------------------- */
  function initHeroCanvas() {
    var studioCanvas = document.getElementById('studio-sky-canvas');
    var biomeCanvas = document.getElementById('biome-horizon-canvas');
    var canvas = studioCanvas || biomeCanvas;
    if (!canvas) return;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var isBiomeHorizon = Boolean(biomeCanvas);
    var width = 0;
    var height = 0;
    var dpr = 1;
    var animId = null;
    var isVisible = true;
    var startTime = performance.now();

    var stars = [];
    for (var s = 0; s < 48; s++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.65,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.9
      });
    }

    var fireflies = [];
    for (var f = 0; f < 16; f++) {
      fireflies.push({
        x: Math.random(),
        y: 0.38 + Math.random() * 0.52,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.006,
        phase: Math.random() * Math.PI * 2
      });
    }

    function getPalette() {
      var isLight = document.documentElement.getAttribute('data-theme') === 'light';
      var biome = document.documentElement.getAttribute('data-biome') || 'midnight';

      if (isLight) {
        if (biome === 'kyoto') {
          return { moon: 'rgba(219, 39, 119, 0.2)', star: 'rgba(109, 40, 217, 0.25)', hillBack: 'rgba(148, 130, 175, 0.22)', hillFront: 'rgba(98, 84, 128, 0.28)', mote: 'rgba(201, 106, 7, 0.42)' };
        }
        if (biome === 'aurora') {
          return { moon: 'rgba(5, 150, 105, 0.18)', star: 'rgba(2, 132, 199, 0.25)', hillBack: 'rgba(100, 145, 142, 0.22)', hillFront: 'rgba(65, 112, 110, 0.28)', mote: 'rgba(5, 150, 105, 0.4)' };
        }
        return { moon: 'rgba(2, 132, 199, 0.18)', star: 'rgba(15, 23, 42, 0.22)', hillBack: 'rgba(120, 138, 168, 0.22)', hillFront: 'rgba(82, 102, 136, 0.28)', mote: 'rgba(2, 132, 199, 0.35)' };
      }

      if (biome === 'kyoto') {
        return { moon: 'rgba(244, 214, 240, 0.16)', star: 'rgba(255, 224, 244, 0.65)', hillBack: 'rgba(42, 22, 60, 0.55)', hillFront: 'rgba(21, 12, 34, 0.8)', mote: 'rgba(255, 173, 41, 0.65)' };
      }
      if (biome === 'aurora') {
        return { moon: 'rgba(167, 243, 208, 0.14)', star: 'rgba(209, 250, 229, 0.65)', hillBack: 'rgba(13, 46, 52, 0.55)', hillFront: 'rgba(7, 25, 30, 0.8)', mote: 'rgba(30, 227, 143, 0.65)' };
      }
      return { moon: 'rgba(186, 230, 253, 0.14)', star: 'rgba(226, 242, 255, 0.65)', hillBack: 'rgba(20, 32, 58, 0.55)', hillFront: 'rgba(10, 17, 33, 0.8)', mote: 'rgba(41, 216, 255, 0.65)' };
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(now) {
      var t = (now - startTime) * 0.001;
      var pal = getPalette();
      ctx.clearRect(0, 0, width, height);

      // Stars
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pal.star;
        ctx.beginPath();
        ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (isBiomeHorizon) {
        // Concentric Zen Moon Halo
        var mx = width * 0.72;
        var my = height * 0.22;
        var baseR = Math.min(width, height) * 0.095;
        for (var ring = 3; ring >= 1; ring--) {
          ctx.fillStyle = pal.moon;
          ctx.globalAlpha = 0.16 / ring;
          ctx.beginPath();
          ctx.arc(mx, my, baseR * (1 + ring * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = pal.moon;
        ctx.beginPath();
        ctx.arc(mx, my, baseR * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Back Mountain Silhouette
        ctx.fillStyle = pal.hillBack;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.78);
        for (var x = 0; x <= width + 24; x += 24) {
          var y = height * 0.75 - Math.sin(x * 0.0055 + 0.6) * 28 - Math.cos(x * 0.012) * 14;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Front Ridge & Torii Silhouette
        ctx.fillStyle = pal.hillFront;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.86);
        for (var x2 = 0; x2 <= width + 24; x2 += 24) {
          var y2 = height * 0.85 - Math.sin(x2 * 0.0075 + 2.2) * 18 - Math.cos(x2 * 0.015) * 9;
          ctx.lineTo(x2, y2);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Minimal Torii Gate Silhouette
        var tx = width * 0.18;
        var ty = height * 0.83;
        ctx.fillStyle = pal.hillFront;
        ctx.fillRect(tx - 16, ty - 28, 3, 28);
        ctx.fillRect(tx + 13, ty - 28, 3, 28);
        ctx.fillRect(tx - 24, ty - 31, 48, 4);
        ctx.fillRect(tx - 19, ty - 22, 38, 3);
      }

      // Drifting Fireflies / Node Motes
      for (var j = 0; j < fireflies.length; j++) {
        var ff = fireflies[j];
        if (!prefersReducedMotion) {
          ff.x = (ff.x + ff.vx * 0.016 + 1) % 1;
          ff.y = ff.y + ff.vy * 0.016;
          if (ff.y < 0.25) ff.y = 0.92;
        }
        var px = ff.x * width;
        var py = ff.y * height;
        var pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.8 + ff.phase));
        ctx.globalAlpha = pulse * 0.8;
        ctx.fillStyle = pal.mote;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      if (!isVisible || document.hidden || prefersReducedMotion) {
        animId = null;
        return;
      }
      drawFrame(now);
      animId = window.requestAnimationFrame(loop);
    }

    function start() {
      drawFrame(performance.now());
      if (!prefersReducedMotion && !animId && isVisible && !document.hidden) {
        animId = window.requestAnimationFrame(loop);
      }
    }

    resize();
    start();

    window.addEventListener('resize', function () {
      resize();
      drawFrame(performance.now());
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        isVisible = entries[0] && entries[0].isIntersecting;
        if (isVisible) {
          start();
        } else if (animId) {
          window.cancelAnimationFrame(animId);
          animId = null;
        }
      });
      observer.observe(canvas);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && isVisible) {
        start();
      } else if (animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
    });

    onBiomeChangeCallbacks.push(function () {
      drawFrame(performance.now());
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initThemeToggle();
    initMobileMenu();
    initBiomeSwitcher();
    initStudioCatalog();
    initCopyEmail();
    initLightbox();
    initSecretAchievement();
    initHeroCanvas();
  });
})();
