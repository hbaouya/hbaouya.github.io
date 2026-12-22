// Behaviour shared by all pages: picture zoom, copy buttons, current section in the menu, source code access.
{
  const zoom = document.createElement('dialog');
  zoom.className = 'zoom';
  zoom.innerHTML = '<button type="button">Close</button><img alt="">';
  document.body.append(zoom);
  zoom.addEventListener('click', e => { if (e.target.tagName !== 'IMG') zoom.close(); });
  document.querySelectorAll('figure button').forEach(b => b.addEventListener('click', () => {
    const from = b.querySelector('img'), to = zoom.querySelector('img');
    to.src = from.src; to.alt = from.alt;
    zoom.showModal();
  }));

  document.querySelectorAll('pre.cmd').forEach(p => {
    const b = document.createElement('button');
    b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
    const text = p.textContent;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text.trim()); b.textContent = 'Copied'; }
      catch { b.textContent = 'Select and copy'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 1600);
    });
    const box = document.createElement('div');
    box.className = 'cp';
    p.before(box); box.append(p, b);
  });

  const links = [...document.querySelectorAll('.top nav a[href^="#"]')];
  if (links.length) {
    const seen = new IntersectionObserver(items => items.forEach(i => {
      if (!i.isIntersecting) return;
      links.forEach(a => a.getAttribute('href') === '#' + i.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }), { rootMargin: '-30% 0px -65% 0px' });
    links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) seen.observe(s); });
  }

  // The archive is encrypted with AES-256-GCM. The key is derived from the access code, which is not stored here.
  const form = document.getElementById('source-form');
  if (form) {
    const out = form.querySelector('output'), button = form.querySelector('button'), input = form.querySelector('input');
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const archive = () => window.SOURCE_ARCHIVE ? Promise.resolve(window.SOURCE_ARCHIVE) : new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'downloads/source.enc.js';
      s.onload = () => ok(window.SOURCE_ARCHIVE); s.onerror = () => no(new Error('load'));
      document.head.append(s);
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const code = input.value.trim();
      if (!code) { out.textContent = 'Enter the access code first.'; input.focus(); return; }
      if (!window.crypto?.subtle) { out.textContent = 'Your browser only allows this over https. Open the site with an https address.'; return; }
      button.disabled = true; out.textContent = 'Checking the code…';
      try {
        const a = await archive();
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(a.salt), iterations: a.iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        const zip = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(a.iv) }, key, bytes(a.data));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
        link.download = a.name;
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        out.textContent = 'Code accepted. ' + a.name + ' is downloading.';
        input.value = '';
      } catch (err) {
        out.textContent = err.message === 'load' ? 'The archive could not be loaded. Try again.' : 'This code is not correct.';
        input.select();
      }
      button.disabled = false;
    });
  }
}
