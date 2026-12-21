(() => {
  const header = document.querySelector('.site-header');
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  const form = document.getElementById('lead-form');
  const status = document.getElementById('form-status');
  const mobileCta = document.querySelector('.mobile-cta');
  const contactSection = document.getElementById('contact');

  // Mobile nav
  const closeNav = () => {
    if (!navToggle || !nav) return;
    navToggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('open');
  };

  navToggle?.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!expanded));
    nav.classList.toggle('open', !expanded);
  });

  nav?.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', closeNav);
  });

  document.addEventListener('click', (e) => {
    if (!nav || !navToggle) return;
    if (nav.classList.contains('open') && !nav.contains(e.target) && !navToggle.contains(e.target)) {
      closeNav();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNav();
      closeModal(document.querySelector('.modal[aria-hidden="false"]'));
    }
  });

  // Smooth scroll with header offset
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      if (anchor.hasAttribute('data-modal-open')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const offset = (header?.offsetHeight || 0) + 12;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      history.pushState(null, '', href);
    });
  });

  // Hide mobile CTA when contact is visible
  if (mobileCta && contactSection && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        mobileCta.style.transform = entry.isIntersecting ? 'translateY(140%)' : '';
        mobileCta.style.opacity = entry.isIntersecting ? '0' : '';
        mobileCta.style.pointerEvents = entry.isIntersecting ? 'none' : '';
      });
    }, { threshold: 0.15 });
    mobileCta.style.transition = 'transform .25s ease, opacity .25s ease';
    io.observe(contactSection);
  }

  // Modals
  const openModal = (modal) => {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    const closeBtn = modal.querySelector('[data-modal-close].modal-close');
    closeBtn?.focus();
  };
  const closeModal = (modal) => {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal[aria-hidden="false"]')) {
      document.body.classList.remove('modal-open');
    }
  };

  document.querySelectorAll('[data-modal-open]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const id = el.getAttribute('data-modal-open');
      openModal(document.getElementById(id));
    });
  });
  document.querySelectorAll('[data-modal-close]').forEach((el) => {
    el.addEventListener('click', () => closeModal(el.closest('.modal')));
  });
  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) closeModal(modal);
    });
  });

  // Form handling
  const setStatus = (type, message) => {
    if (!status) return;
    status.className = 'form-status ' + (type || '');
    status.textContent = message || '';
  };

  const phoneInput = document.getElementById('phone');
  phoneInput?.addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) { e.target.value = ''; return; }
    let d = digits;
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ') ' + d.slice(4, 7);
    if (d.length >= 7) out += '-' + d.slice(7, 9);
    if (d.length >= 9) out += '-' + d.slice(9, 11);
    e.target.value = out;
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('', '');
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!form.checkValidity()) {
      form.reportValidity();
      setStatus('error', 'Пожалуйста, заполните обязательные поля и подтвердите согласие на обработку данных.');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const payload = {
      ...data,
      consent: !!data.consent,
      submittedAt: new Date().toISOString(),
      source: window.location.href,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправляем...';

    try {
      // Configure endpoint for production:
      // form.dataset.endpoint = "https://your-api/lead";
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Request failed');
      } else {
        // Demo mode: store locally so the form is functional without backend.
        const leads = JSON.parse(localStorage.getItem('dp_leads') || '[]');
        leads.push(payload);
        localStorage.setItem('dp_leads', JSON.stringify(leads));
        console.info('Lead captured (demo mode):', payload);
        await new Promise((r) => setTimeout(r, 500));
      }

      form.reset();
      setStatus('success', 'Спасибо! Заявка отправлена. Мы свяжемся с вами, чтобы обсудить проект и подготовить индивидуальный расчёт.');
    } catch (err) {
      console.error(err);
      setStatus('error', 'Не удалось отправить заявку. Пожалуйста, попробуйте ещё раз или свяжитесь с нами по телефону или email.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Получить расчёт стоимости дома';
    }
  });
})();