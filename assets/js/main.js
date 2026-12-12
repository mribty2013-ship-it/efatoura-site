// Menu mobile, apparition au défilement, année du pied de page, formulaire de contact.
(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    header.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => header.classList.remove('open')));
  }

  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('visible'));
  }

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  const form = document.querySelector('#contact-form');
  if (form) {
    const status = document.querySelector('#contact-status');
    const button = document.querySelector('#contact-submit');
    const fallback = () => {
      const d = new FormData(form);
      const subject = `${d.get('subject') || 'Contact'} — ${d.get('company') || d.get('name') || 'eFatoura'}`;
      const body = [
        `Nom : ${d.get('name') || ''}`,
        `Société / cabinet : ${d.get('company') || ''}`,
        `Téléphone : ${d.get('phone') || ''}`,
        `E-mail : ${d.get('email') || ''}`,
        `Profil : ${d.get('profile') || ''}`,
        '',
        String(d.get('message') || ''),
      ].join('\n');
      const mail = `mailto:contact@efatoura.ma?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (status) {
        status.hidden = false;
        status.innerHTML = `L'envoi automatique n'a pas abouti. Écrivez à <a href="${mail}">contact@efatoura.ma</a> ou appelez le <a href="tel:+212669797991">06 69 79 79 91</a>.`;
      }
    };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const d = new FormData(form);
      const website = String(d.get('website') || '');
      if (button) {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.textContent = 'Envoi…';
      }
      if (status) status.hidden = true;
      try {
        const response = await fetch('https://istggiyhuapxnocalxcv.supabase.co/functions/v1/contact-inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: d.get('name') || '',
            company: d.get('company') || '',
            email: d.get('email') || '',
            phone: d.get('phone') || '',
            subject: d.get('subject') || '',
            message: d.get('message') || '',
            profile: d.get('profile') || '',
            website,
            page: location.href,
          }),
        });
        if (!response.ok) throw new Error('status');
        if (website.trim()) {
          if (status) {
            status.hidden = false;
            status.textContent = 'Votre demande est enregistrée. Nous revenons vers vous pour la démonstration.';
          }
          form.reset();
          return;
        }
        if (status) {
          status.hidden = false;
          status.textContent = 'Votre demande est enregistrée. Nous revenons vers vous pour la démonstration.';
        }
        form.reset();
      } catch (_) {
        if (website.trim()) {
          if (status) {
            status.hidden = false;
            status.textContent = 'Votre demande est enregistrée. Nous revenons vers vous pour la démonstration.';
          }
          form.reset();
        } else {
          fallback();
        }
      } finally {
        if (button) {
          button.disabled = false;
          button.removeAttribute('aria-busy');
          button.textContent = 'Envoyer la demande';
        }
      }
    });
  }
})();
