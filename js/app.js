/* ── PRELOADER ── */
// Hide once the hero image is ready (the only above-the-fold critical asset)
// rather than waiting for window.load. Falls back to window.load on flaky
// networks; CSS has an 8s safety net as a final fallback.
(() => {
  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    document.getElementById('preloader')?.classList.add('hidden');
    try { sessionStorage.setItem('kf:visited', '1'); } catch (e) {}
  };
  const ready = () => {
    const heroImg = document.querySelector('.hero-bg-img');
    if (!heroImg) { hide(); return; }
    const finish = () => setTimeout(hide, 200);
    if (heroImg.complete && heroImg.naturalWidth > 0) {
      finish();
    } else if (heroImg.decode) {
      heroImg.decode().then(finish).catch(finish);
    } else {
      heroImg.addEventListener('load', finish, { once: true });
      heroImg.addEventListener('error', finish, { once: true });
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready, { once: true });
  } else {
    ready();
  }
  window.addEventListener('load', hide);
})();

/* ── DYNAMIC COPYRIGHT YEAR ── */
const copyYearEl = document.getElementById('copyYear');
if (copyYearEl) copyYearEl.textContent = new Date().getFullYear();

/* ── PHONE NUMBER (single source of truth: body[data-phone]) ── */
const PHONE = document.body.dataset.phone || '919160123192';
const phoneDisplay = `+${PHONE.slice(0,2)} ${PHONE.slice(2,7)} ${PHONE.slice(7)}`;
document.querySelectorAll('a[href^="tel:"]').forEach(a => { a.href = `tel:+${PHONE}`; });
document.querySelectorAll('a[href*="wa.me/"]').forEach(a => {
  a.href = a.getAttribute('href').replace(/wa\.me\/\d+/, `wa.me/${PHONE}`);
});
document.querySelectorAll('[data-phone-display]').forEach(el => { el.textContent = phoneDisplay; });

/* ── SCROLL HANDLERS (rAF-coalesced: progress bar + back-to-top + navbar + hero parallax) ── */
const progressBar = document.getElementById('progress-bar');
const backTopBtn = document.getElementById('back-top');
const navbarEl = document.getElementById('navbar');
const heroBg = document.getElementById('heroBg');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
reduceMotion.addEventListener('change', () => { if (heroBg && reduceMotion.matches) heroBg.style.transform = ''; });
let scrollTicking = false;
function onScroll() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const pct = y / (document.documentElement.scrollHeight - vh) * 100;
    if (progressBar) progressBar.style.width = pct + '%';
    backTopBtn?.classList.toggle('visible', y > 500);
    navbarEl?.classList.toggle('scrolled', y > 60);
    if (heroBg && !reduceMotion.matches && y < vh * 1.2) heroBg.style.transform = `translateY(${y * 0.38}px)`;
    scrollTicking = false;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ── MOBILE MENU ── */
const mobileMenuEl = document.getElementById('mobileMenu');
const hamburgerEl = document.getElementById('hamburger');
const isMenuOpen = () => mobileMenuEl?.classList.contains('open');
let menuStatePushed = false;
function openMenu() {
  if (isMenuOpen()) return;
  mobileMenuEl?.classList.add('open');
  hamburgerEl?.classList.add('open');
  if (!menuStatePushed) {
    try { history.pushState({ menu: true }, ''); menuStatePushed = true; } catch (e) {}
  }
}
function closeMenu() {
  if (!isMenuOpen()) return;
  mobileMenuEl?.classList.remove('open');
  hamburgerEl?.classList.remove('open');
  // Pop the entry we pushed so back/forward stays balanced.
  if (menuStatePushed) {
    menuStatePushed = false;
    try { history.back(); } catch (e) {}
  }
}
window.addEventListener('popstate', () => {
  // User hit back while menu open — close visually without re-popping history.
  if (isMenuOpen()) {
    mobileMenuEl?.classList.remove('open');
    hamburgerEl?.classList.remove('open');
  }
  menuStatePushed = false;
});
function toggleMenu() { isMenuOpen() ? closeMenu() : openMenu(); }
if (hamburgerEl) {
  hamburgerEl.addEventListener('click', toggleMenu);
  hamburgerEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleMenu(); }
  });
}
mobileMenuEl?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isMenuOpen()) closeMenu(); });
document.addEventListener('click', (e) => {
  if (!isMenuOpen()) return;
  if (mobileMenuEl?.contains(e.target) || hamburgerEl?.contains(e.target)) return;
  closeMenu();
});
window.addEventListener('popstate', () => { if (isMenuOpen()) closeMenu(); });

/* ── SCROLL REVEAL ── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ── SCROLL SPY ── */
const spySections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');
const spyObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(a => a.classList.remove('active'));
      const a = document.querySelector(`.nav-links a[href="#${e.target.id}"]`);
      if (a) a.classList.add('active');
    }
  });
}, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
spySections.forEach(s => spyObserver.observe(s));

/* ── COUNTER ANIMATION ── */
const counterEls = document.querySelectorAll('.stat-num[data-target]');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion) {
  // Respect user preference: show final value, no animation.
  counterEls.forEach(el => {
    el.textContent = el.dataset.target + (el.dataset.suffix || '');
  });
} else {
  // Prime to 0 before the observer fires so the first animated frame doesn't
  // flash from the SSR'd final value down to 0 and back up.
  counterEls.forEach(el => {
    el.textContent = '0' + (el.dataset.suffix || '');
  });
  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseInt(el.dataset.target, 10);
      const suffix = el.dataset.suffix || '';
      let start = 0;
      const step = (ts) => {
        if (!start) start = ts;
        const p = Math.min((ts - start) / 1600, 1);
        el.textContent = Math.floor((1 - Math.pow(1 - p, 3)) * target) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      observer.unobserve(el);
    });
  }, { threshold: 0.6 });
  counterEls.forEach(el => counterObserver.observe(el));
}

/* ── GALLERY LIGHTBOX ── */
const lightboxEl = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxCounter = document.getElementById('lightboxCounter');
const galleryData = [];
let lbIndex = 0;
document.querySelectorAll('.gallery-item').forEach((item, i) => {
  const img = item.querySelector('img');
  if (!img) return;
  galleryData.push({ src: img.src, caption: item.dataset.caption || '' });
  item.addEventListener('click', () => openLightbox(i));
});
function openLightbox(i) {
  if (!lightboxEl) return;
  lbIndex = i; updateLightbox();
  lightboxEl.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  if (!lightboxEl) return;
  lightboxEl.classList.remove('active');
  document.body.style.overflow = '';
}
function lightboxNav(d) {
  if (!galleryData.length) return;
  lbIndex = (lbIndex + d + galleryData.length) % galleryData.length;
  updateLightbox();
}
function updateLightbox() {
  const d = galleryData[lbIndex];
  if (!d) return;
  if (lightboxImg) {
    lightboxImg.style.animation = 'none'; lightboxImg.offsetHeight; lightboxImg.style.animation = '';
    lightboxImg.src = d.src; lightboxImg.alt = d.caption;
  }
  if (lightboxCaption) lightboxCaption.textContent = d.caption;
  if (lightboxCounter) lightboxCounter.textContent = `${lbIndex + 1} / ${galleryData.length}`;
}
if (lightboxEl) {
  lightboxEl.querySelector('.lightbox-close')?.addEventListener('click', closeLightbox);
  lightboxEl.querySelector('.lightbox-prev')?.addEventListener('click', () => lightboxNav(-1));
  lightboxEl.querySelector('.lightbox-next')?.addEventListener('click', () => lightboxNav(1));
  lightboxEl.addEventListener('click', function(e) { if (e.target === this) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (!lightboxEl.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxNav(-1);
    if (e.key === 'ArrowRight') lightboxNav(1);
  });
  let touchX = 0;
  lightboxEl.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; });
  lightboxEl.addEventListener('touchend', e => {
    const d = touchX - e.changedTouches[0].clientX;
    if (Math.abs(d) > 50) lightboxNav(d > 0 ? 1 : -1);
  });
}

/* ── TESTIMONIALS MARQUEE (duplicate cards for seamless infinite loop) ── */
const tTrack = document.getElementById('testimonialsTrack');
if (tTrack) {
  const focusableSel = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
  Array.from(tTrack.children).forEach(card => {
    const clone = card.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    // `inert` removes the subtree from the focus/AT order in modern browsers.
    clone.inert = true;
    // Fallback for browsers without `inert`: take every focusable descendant
    // out of the tab order so keyboard users don't land on duplicate content.
    clone.querySelectorAll(focusableSel).forEach(el => {
      el.setAttribute('tabindex', '-1');
      el.setAttribute('aria-hidden', 'true');
    });
    tTrack.appendChild(clone);
  });

  const tPauseBtn = document.getElementById('testimonialsPauseBtn');
  if (tPauseBtn) {
    const iconEl = tPauseBtn.querySelector('.testimonials-pause-icon');
    const labelEl = tPauseBtn.querySelector('.testimonials-pause-label');
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = reduceMq.matches;
    const render = () => {
      tTrack.classList.toggle('is-paused', paused);
      iconEl.textContent = paused ? '▶' : '❚❚';
      labelEl.textContent = paused ? 'Play testimonials' : 'Pause testimonials';
    };
    render();
    tPauseBtn.addEventListener('click', () => { paused = !paused; render(); });
    // If OS reduce-motion is toggled at runtime, force pause; don't auto-resume
    // when it turns off (user may have already chosen their preferred state).
    reduceMq.addEventListener('change', (e) => {
      if (e.matches && !paused) { paused = true; render(); }
    });
  }
}

/* ── FAQ ACCORDION ── */
function toggleFaq(q) {
  const item = q.parentElement;
  const wasOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
  if (!wasOpen) item.classList.add('open');
}
document.querySelectorAll('.faq-question').forEach(q => {
  q.addEventListener('click', () => toggleFaq(q));
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFaq(q); }
  });
});

/* ── WHATSAPP TOOLTIP ── */
(() => {
  const t = document.getElementById('waTooltip');
  if (!t) return;
  let dismissed = false;
  try { dismissed = localStorage.getItem('kf:waDismissed') === '1'; } catch (e) {}
  if (dismissed) return;
  let hideTimer;
  const hide = () => { t.classList.remove('show'); clearTimeout(hideTimer); };
  const showTimer = setTimeout(() => {
    t.classList.add('show');
    hideTimer = setTimeout(hide, 4500);
  }, 3500);
  document.getElementById('waTooltipClose')?.addEventListener('click', (e) => {
    e.stopPropagation();
    hide();
    clearTimeout(showTimer);
    try { localStorage.setItem('kf:waDismissed', '1'); } catch (e) {}
  });
})();

/* ── INQUIRY FORM → WHATSAPP ── */
(() => {
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;
const phoneDigits = (s) => (s.match(/\d/g) || []).length;
function setFieldError(el, hasError) {
  if (!el) return;
  el.classList.toggle('field-error', hasError);
  el.setAttribute('aria-invalid', hasError ? 'true' : 'false');
}
function sendWhatsAppEnquiry(e) {
  e.preventDefault();
  const get = (id) => document.getElementById(id);
  const v = (id) => get(id)?.value ?? '';
  const nameEl = get('fname'), phoneEl = get('fphone'), eventEl = get('fevent'), guestsEl = get('fguests');
  const name = v('fname').trim();
  const phone = v('fphone').trim();
  const eventType = v('fevent');
  const date = v('fdate');
  const guests = v('fguests');
  const budget = v('fbudget').trim();
  const msg = v('fmessage').trim().slice(0, 800);

  const errors = [];
  if (!name) { setFieldError(nameEl, true); errors.push(nameEl); } else setFieldError(nameEl, false);
  if (!phone || !PHONE_RE.test(phone) || phoneDigits(phone) < 7) { setFieldError(phoneEl, true); errors.push(phoneEl); } else setFieldError(phoneEl, false);
  if (!eventType) { setFieldError(eventEl, true); errors.push(eventEl); } else setFieldError(eventEl, false);
  if (!guests) { setFieldError(guestsEl, true); errors.push(guestsEl); } else setFieldError(guestsEl, false);
  if (errors.length) { errors[0]?.focus(); return; }

  const text = encodeURIComponent(
    `Hello! I'd like to enquire about booking KeyFarm Space.\n\n` +
    `Name: ${name}\n` +
    `Phone: ${phone}\n` +
    `Event Type: ${eventType}\n` +
    `Preferred Date: ${date || 'Flexible'}\n` +
    `Guest Count: ${guests}\n` +
    `Budget: ${budget || 'Not specified'}\n` +
    `Details: ${msg || 'None'}`
  );
  window.location.href = `https://wa.me/${PHONE}?text=${text}`;
}
const inquiryFormEl = document.getElementById('inquiryForm');
inquiryFormEl?.addEventListener('submit', sendWhatsAppEnquiry);
inquiryFormEl?.addEventListener('input', (e) => {
  if (e.target.classList?.contains('field-error')) setFieldError(e.target, false);
});
const fdateEl = document.getElementById('fdate');
if (fdateEl) {
  // Recompute on focus so a page left open past midnight still rejects today-1.
  const setMinToToday = () => {
    const now = new Date();
    fdateEl.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  setMinToToday();
  fdateEl.addEventListener('focus', setMinToToday);
}
const fmsgEl = document.getElementById('fmessage');
const fmsgCounterEl = document.getElementById('fmessageCounter');
if (fmsgEl && fmsgCounterEl) {
  const renderCounter = () => {
    const len = fmsgEl.value.length;
    if (len === 0) { fmsgCounterEl.textContent = ''; fmsgCounterEl.classList.remove('warn'); return; }
    fmsgCounterEl.textContent = `${len} / 800`;
    fmsgCounterEl.classList.toggle('warn', len >= 500);
  };
  fmsgEl.addEventListener('input', renderCounter);
}
})();

const floatWaWrap = document.querySelector('.float-wa-wrap');
const contactSection = document.getElementById('contact');
if (floatWaWrap && contactSection) {
  new IntersectionObserver((entries) => {
    entries.forEach(e => floatWaWrap.classList.toggle('dim', e.isIntersecting));
  }, { threshold: 0.15 }).observe(contactSection);
}
