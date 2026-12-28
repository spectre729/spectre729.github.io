(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme toggle ---------- */
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  let storedTheme;
  try { storedTheme = localStorage.getItem('theme'); } catch { /* Storage may be disabled. */ }
  if (storedTheme) root.setAttribute('data-theme', storedTheme);
  updateThemeIcon();

  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch { /* Theme still works for this page. */ }
    updateThemeIcon();
  });

  function updateThemeIcon() {
    const current = root.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    themeToggle.textContent = current === 'dark' ? '☀️' : '🌙';
    themeToggle.setAttribute('aria-pressed', String(current === 'dark'));
  }

  /* ---------- Mobile nav ---------- */
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  root.classList.add('js');
  function closeMenu() {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) {
      closeMenu();
      navToggle.focus();
    }
  });
  window.matchMedia('(max-width: 720px)').addEventListener('change', closeMenu);
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- Navbar scroll state ---------- */
  const navbar = document.getElementById('navbar');
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 12);
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Active nav link (per page) ---------- */
  const currentPage = document.body.getAttribute('data-page');
  document.querySelectorAll('.nav-link').forEach(link => {
    const active = link.getAttribute('data-page') === currentPage;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    root.classList.add('reveal-enabled');
    revealEls.forEach(el => revealObserver.observe(el));
    document.addEventListener('focusin', event => {
      const section = event.target.closest('.reveal');
      if (section) section.classList.add('is-visible');
    });
  }

  /* ---------- Hero canvas particle background ---------- */
  const canvas = document.getElementById('bg-canvas');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const hero = canvas.parentElement;
    let frameId = null;
    let heroVisible = true;
    let particles = [];
    let width, height;

    function resize() {
      width = canvas.width = hero.clientWidth;
      height = canvas.height = hero.clientHeight;
      const count = Math.min(70, Math.floor((width * height) / 18000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.6 + 0.6,
      }));
    }

    function isDark() {
      return (root.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      const dotColor = isDark() ? 'rgba(139,147,247,0.55)' : 'rgba(79,91,213,0.4)';
      const lineColor = isDark() ? 'rgba(139,147,247,' : 'rgba(79,91,213,';

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.strokeStyle = `${lineColor}${(1 - dist / 110) * 0.25})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      ctx.fillStyle = dotColor;
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      frameId = requestAnimationFrame(tick);
    }

    function syncAnimation() {
      const shouldAnimate = heroVisible && !document.hidden;
      if (shouldAnimate && frameId === null) frameId = requestAnimationFrame(tick);
      if (!shouldAnimate && frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncAnimation);
    if ('IntersectionObserver' in window) {
      const heroObserver = new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        syncAnimation();
      });
      heroObserver.observe(hero);
    }
    syncAnimation();
  }
})();
