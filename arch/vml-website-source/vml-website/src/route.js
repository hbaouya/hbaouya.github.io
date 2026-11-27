import { useEffect, useState } from 'react';

// Hash routes (#/docs, #/tutorial#step-3 is written #/tutorial/step-3) work on GitHub Pages
// without any server rewrite.
function parse() {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [page, section] = h.split('/');
  return { page: page || 'home', section: section || '' };
}

export function useRoute(ready = true) {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (route.section) {
      const el = document.getElementById(route.section);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [route.page, route.section, ready]);
  return route;
}

export const href = (page, section) => `#/${page}${section ? `/${section}` : ''}`;
