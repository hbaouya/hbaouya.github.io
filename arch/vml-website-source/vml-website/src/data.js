import { useEffect, useState } from 'react';

// data.json lives in public/ and is fetched at run time, so the publications, the maintainer,
// the downloads and the update-site URL can be changed on the deployed site without a rebuild.
export const asset = (path) => `${import.meta.env.BASE_URL}${path}`;

export function useSiteData() {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    fetch(asset('data.json'), { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`data.json: HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => setState({ data, error: null }))
      .catch((error) => setState({ data: null, error }));
  }, []);
  return state;
}

// The p2 URL users paste in Eclipse. data.json site.updateSiteUrl wins; otherwise it is derived
// from where the site is served (…/updates/ next to index.html), which is right on GitHub Pages.
export function updateSiteUrl(data) {
  const configured = data?.site?.updateSiteUrl;
  if (configured) return configured.endsWith('/') ? configured : `${configured}/`;
  return new URL(asset('updates/'), window.location.href).href.replace(/#.*$/, '');
}
