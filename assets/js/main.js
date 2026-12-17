// Menu mobile, apparition au défilement, année du pied de page, formulaire de contact (API + repli).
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
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const PHONE_RE = /^\+?[0-9][0-9 ().-]{7,19}$/;
    const statusBox = form.querySelector('#contact-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    const defaultBtnText = submitBtn ? submitBtn.textContent : 'Envoyer la demande';
    const endpoint = form.getAttribute('data-endpoint') || '';
    const waDigits = (form.getAttribute('data-whatsapp') || '212669797991').replace(/\D/g, '');

    const clearInvalid = () => {
      form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    };

    form.querySelectorAll('input, select, textarea').forEach((field) => {
      field.addEventListener('input', () => field.removeAttribute('aria-invalid'));
      field.addEventListener('change', () => field.removeAttribute('aria-invalid'));
    });

    const buildFallbackLinks = (payload) => {
      const profileSelect = form.querySelector('#profile');
      const profileLabel = profileSelect && profileSelect.selectedIndex >= 0
        ? profileSelect.options[profileSelect.selectedIndex].textContent
        : payload.profile;
      const subject = `${payload.subject || 'Contact'} — ${payload.company || payload.name || 'eFatoura'}`;
      const lines = [
        `Nom : ${payload.name}`,
        `Profil : ${profileLabel}`,
        payload.company ? `Société / cabinet : ${payload.company}` : null,
        payload.phone ? `Téléphone : ${payload.phone}` : null,
        `E-mail : ${payload.email}`,
        '',
        payload.message,
      ].filter((line) => line !== null);
      const body = lines.join('\n');
      return {
        mailto: `mailto:factures@efatoura.ma?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
        whatsapp: `https://wa.me/${waDigits}?text=${encodeURIComponent(`Bonjour, ${subject}\n\n${body}`)}`,
      };
    };

    const showStatus = (kind, text, actions) => {
      if (!statusBox) return;
      statusBox.className = `form-status ${kind === 'success' ? 'is-success' : 'is-error'}`;
      statusBox.textContent = '';
      const p = document.createElement('p');
      p.textContent = text;
      statusBox.appendChild(p);
      if (actions && actions.length > 0) {
        const bar = document.createElement('div');
        bar.className = 'form-status-actions';
        actions.forEach((act) => {
          const a = document.createElement('a');
          a.className = act.className;
          a.href = act.href;
          a.textContent = act.label;
          if (act.external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          bar.appendChild(a);
        });
        statusBox.appendChild(bar);
      }
      statusBox.hidden = false;
    };

    const failField = (selector, message) => {
      const el = form.querySelector(selector);
      if (el) {
        el.setAttribute('aria-invalid', 'true');
        el.focus();
      }
      showStatus('error', message);
    };

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      clearInvalid();

      const d = new FormData(form);
      const name = String(d.get('name') || '').trim();
      const profile = String(d.get('profile') || '').trim();
      const company = String(d.get('company') || '').trim();
      const email = String(d.get('email') || '').trim();
      const phone = String(d.get('phone') || '').trim();
      const subject = String(d.get('subject') || '').trim();
      const message = String(d.get('message') || '').trim();
      const website = String(d.get('website') || '');

      if (name.length < 2 || name.length > 120) {
        failField('#name', 'Merci d’indiquer votre nom et prénom (au moins 2 caractères).');
        return;
      }
      if (!profile) {
        failField('#profile', 'Merci de choisir votre profil.');
        return;
      }
      if (company && (company.length < 2 || company.length > 160)) {
        failField('#company', 'Le nom de votre société ou cabinet doit contenir au moins 2 caractères (ou rester vide).');
        return;
      }
      if (!EMAIL_RE.test(email) || email.length > 254) {
        failField('#email', 'Merci d’indiquer une adresse e-mail valide.');
        return;
      }
      if (phone && (phone.length > 30 || !PHONE_RE.test(phone))) {
        failField('#phone', 'Merci d’indiquer un numéro de téléphone valide (ex. 06 12 34 56 78) ou de laisser le champ vide.');
        return;
      }
      if (subject.length < 2 || subject.length > 200) {
        failField('#subject', 'Merci de choisir un objet.');
        return;
      }
      if (message.length < 1 || message.length > 4000) {
        failField('#message', 'Merci d’ajouter un court message décrivant votre besoin.');
        return;
      }

      const payload = { name, email, profile, subject, message, website };
      if (phone) payload.phone = phone;
      if (company) payload.company = company;
      const fallback = buildFallbackLinks(payload);

      if (!endpoint) {
        window.location.href = fallback.mailto;
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Envoi en cours…';
      }
      form.setAttribute('aria-busy', 'true');
      if (statusBox) statusBox.hidden = true;

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 15000) : null;

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined,
        });
        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          data = null;
        }

        if (res.ok && data && data.ok === true) {
          form.reset();
          showStatus(
            'success',
            'Merci ! Votre demande a bien été envoyée. Notre équipe revient vers vous rapidement.',
            [
              {
                label: 'Écrire aussi sur WhatsApp',
                href: `https://wa.me/${waDigits}?text=${encodeURIComponent('Bonjour, je viens d’envoyer une demande de démonstration sur efatoura.ma.')}`,
                className: 'btn btn-wa',
                external: true,
              },
            ],
          );
          return;
        }

        if (res.status === 429 || (data && data.error === 'trop_de_demandes')) {
          showStatus(
            'error',
            'Vous avez déjà envoyé plusieurs demandes récemment. Merci de patienter quelques minutes, ou contactez-nous directement :',
            [
              { label: 'Envoyer sur WhatsApp', href: fallback.whatsapp, className: 'btn btn-wa', external: true },
              { label: 'Ouvrir ma messagerie', href: fallback.mailto, className: 'btn btn-outline', external: false },
            ],
          );
          return;
        }

        if (res.status === 400) {
          showStatus(
            'error',
            'Certains champs semblent incomplets ou invalides. Merci de vérifier votre nom, votre e-mail, votre téléphone et votre message.',
          );
          return;
        }

        showStatus(
          'error',
          'L’envoi direct est momentanément indisponible. Vous pouvez réessayer ou transmettre votre message déjà prérempli :',
          [
            { label: 'Ouvrir ma messagerie', href: fallback.mailto, className: 'btn btn-outline', external: false },
            { label: 'Envoyer sur WhatsApp', href: fallback.whatsapp, className: 'btn btn-wa', external: true },
          ],
        );
      } catch (_) {
        showStatus(
          'error',
          'Impossible de joindre le serveur pour le moment. Vous pouvez réessayer ou transmettre votre message déjà prérempli :',
          [
            { label: 'Ouvrir ma messagerie', href: fallback.mailto, className: 'btn btn-outline', external: false },
            { label: 'Envoyer sur WhatsApp', href: fallback.whatsapp, className: 'btn btn-wa', external: true },
          ],
        );
      } finally {
        if (timer !== null) window.clearTimeout(timer);
        form.removeAttribute('aria-busy');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }
})();
