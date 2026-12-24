// Behaviour shared by all pages: picture zoom, copy buttons, current section in the menu.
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
}
