/*
 * Renders every page of the site from data/site.json.
 * The HTML files only say which page they are (<body data-page="...">); all content lives in the JSON file.
 * Text fields of the JSON may contain simple HTML (links, <em>, <strong>, <code>); they are written by the
 * site maintainer and inserted as HTML.
 */
(function () {
  'use strict';

  var DATA_URL = './data/site.json';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fill(tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }
  function map(list, fn) { return (list || []).map(fn).join('\n'); }
  function stripTags(s) { var d = document.createElement('div'); d.innerHTML = s; return d.textContent; }

  function btn(a) {
    var attrs = a.external ? ' target="_blank" rel="noopener"' : '';
    if (a.download) attrs += ' download';
    return '<a class="btn' + (a.primary ? ' primary' : '') + '" href="' + esc(a.href) + '"' + attrs + '>' + a.label + '</a>';
  }
  function secHead(eyebrow, title, intro) {
    return '<div class="sec-head">' + (eyebrow ? '<p class="eyebrow">' + eyebrow + '</p>' : '') +
      '<h2>' + title + '</h2>' + (intro ? '<p>' + intro + '</p>' : '') + '</div>';
  }
  function section(inner, opts) {
    opts = opts || {};
    return '<section' + (opts.id ? ' id="' + opts.id + '"' : '') + (opts.band ? ' class="band"' : '') +
      '><div class="wrap' + (opts.wrapClass ? ' ' + opts.wrapClass : '') + '">' + inner + '</div></section>';
  }
  function pageHero(eyebrow, title, lead, actions) {
    return '<div class="page-hero"><div class="wrap"><p class="eyebrow">' + eyebrow + '</p><h1>' + title + '</h1>' +
      (lead ? '<p class="lead">' + lead + '</p>' : '') +
      (actions && actions.length ? '<div class="actions">' + map(actions, btn) + '</div>' : '') + '</div></div>';
  }
  function steps(list) {
    return '<ol class="steps">' + map(list, function (s) { return '<li><h3>' + s.title + '</h3><p>' + s.text + '</p></li>'; }) + '</ol>';
  }
  function kv(rows) {
    return '<dl class="kv">' + map(rows, function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }) + '</dl>';
  }
  function fleetHref(f) { return './fleet.html?robots=' + f.robots; }
  function fleetCards(fleets) {
    return '<div class="fleet-links">' + map(fleets, function (f) {
      return '<a class="fleet-link" href="' + fleetHref(f) + '"><span class="big">' + f.robots + ' <small>robots</small></span><p>' +
        f.carts + ' carts, ' + f.requests + ' delivery requests, ' + f.components + ' BIP components, ' + f.connectors + ' connectors.</p></a>';
    }) + '</div>';
  }
  function figure(g) {
    return '<figure' + (g.contain ? ' class="svg"' : '') + '><a href="' + esc(g.image) + '" target="_blank" rel="noopener"><img src="' +
      esc(g.image) + '" alt="' + esc(g.alt || g.title) + '" loading="lazy"></a><figcaption><b>' + g.title + '</b>' + g.caption + '</figcaption></figure>';
  }

  // ------------------------------------------------------------------ pages
  var pages = {};

  pages.home = function (d) {
    var h = d.home, c = d.contact, ci = d.citation;
    document.title = d.site.title;
    return '<div class="hero"><div class="wrap">' + logo(d, 'hero-logo') +
      '<p class="eyebrow">' + h.eyebrow + '</p><h1>' + h.title + '</h1><p class="lead">' + h.lead + '</p>' +
      '<div class="actions">' + map(h.actions, btn) + '</div>' +
      '<p class="facts">' + map(h.facts, function (f) { return '<span><b>' + f.label + '</b> ' + f.value + '</span>'; }) + '</p>' +
      '</div></div>' +
      section(secHead(h.overview.eyebrow, h.overview.title, h.overview.intro) +
        '<div class="prose">' + map(h.overview.paragraphs, function (p) { return '<p>' + p + '</p>'; }) + '</div>' +
        '<div class="pipeline">' + map(h.overview.pipeline, function (s) {
          return '<div class="stage"><span class="tag">' + s.tag + '</span><h3>' + s.title + '</h3><p>' + s.text + '</p></div>';
        }) + '</div>', { id: 'overview' }) +
      section(secHead(h.fleets.eyebrow, h.fleets.title, h.fleets.intro) + fleetCards(d.fleets), { id: 'fleets', band: true }) +
      section(secHead(h.scope.eyebrow, h.scope.title) + '<div class="notice"><h3>' + h.scope.boxTitle + '</h3>' +
        map(h.scope.paragraphs, function (p) { return '<p>' + p + '</p>'; }) + '</div>', { id: 'scope' }) +
      section(secHead(h.credits.eyebrow, h.credits.title) + '<div class="prose">' +
        map(h.credits.paragraphs, function (p) { return '<p>' + p + '</p>'; }) + '</div>', { id: 'credits', band: true }) +
      section(secHead(ci.eyebrow, ci.title, ci.intro) + '<div class="cite"><p class="ref">' + ci.reference + '</p>' +
        '<div class="bib-wrap"><pre class="bib" id="bibtex">' + esc(ci.bibtex) + '</pre>' +
        '<button class="copy" type="button" id="copy-bib">Copy BibTeX</button></div></div>', { id: 'citation' }) +
      section(secHead(c.eyebrow, c.title, c.intro) + '<div class="cards"><div class="card"><h3>' + c.name + '</h3><p>' + c.role + '</p>' +
        '<p>Affiliation: ' + contactValue(c.affiliation) + '</p><p>Email: ' + contactValue(c.email, 'mailto:') + '</p>' +
        '<p>Web: ' + contactValue(c.web, '') + '</p></div>' +
        '<div class="card"><h3>' + c.noteTitle + '</h3><p>' + c.note + '</p></div></div>', { id: 'contact', band: true });
  };

  // a value still in [brackets] is shown as a placeholder; an email or URL becomes a link
  function contactValue(v, linkPrefix) {
    v = String(v || '');
    if (/^\[.*\]$/.test(v)) return '<span class="ph">' + esc(v) + '</span>';
    if (linkPrefix === 'mailto:' && v.indexOf('@') > 0) return '<a href="mailto:' + esc(v) + '">' + esc(v) + '</a>';
    if (linkPrefix === '' && /^https?:\/\//.test(v)) return '<a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v.replace(/^https?:\/\//, '')) + '</a>';
    return v;
  }

  pages.tutorial = function (d) {
    var t = d.tutorial;
    var rows = map(d.fleets, function (f) {
      var r = f.results;
      return '<tr><td><a href="' + fleetHref(f) + '">' + f.robots + ' robots</a></td>' +
        [f.carts, f.requests, f.components, f.connectors, r.simTime, r.deliveriesPerMin, r.distance, r.meanWait, r.utilisation, r.conflicts]
          .map(function (v) { return '<td class="num">' + esc(v) + '</td>'; }).join('') + '</tr>';
    });
    return pageHero(t.eyebrow, t.title, t.lead) +
      section(secHead('Before you start', 'Prerequisites') + '<ul class="linklist">' +
        map(t.prerequisites, function (p) { return '<li>' + p.title + '<span>' + p.text + '</span></li>'; }) + '</ul>') +
      section(secHead('Common steps', 'Steps from scenario to fleet') + steps(t.steps), { band: true }) +
      section(secHead('Choose your fleet', 'Case studies') + fleetCards(d.fleets) +
        '<div class="table-scroll"><table><thead><tr><th>Fleet</th><th>Carts</th><th>Requests</th><th>BIP comp.</th><th>Connectors</th>' +
        '<th>Sim. time (s)</th><th>Deliveries / min</th><th>Distance (m)</th><th>Mean wait (s)</th><th>Utilisation</th><th>Conflicts</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div><p class="caption">' + t.resultsCaption + '</p>');
  };

  pages.fleet = function (d) {
    var want = parseInt(new URLSearchParams(location.search).get('robots') || '', 10);
    var i = 0;
    d.fleets.forEach(function (f, k) { if (f.robots === want) i = k; });
    var f = d.fleets[i], r = f.results, fp = d.fleetPage;
    document.title = f.robots + ' robots | ' + d.site.brand;
    markNav(fleetHref(f));
    var vars = { robots: f.robots, carts: f.carts, requests: f.requests };
    var prev = i > 0 ? '<a class="btn" href="' + fleetHref(d.fleets[i - 1]) + '">&larr; ' + d.fleets[i - 1].robots + ' robots</a>'
      : '<a class="btn" href="./tutorial.html">&larr; Tutorial</a>';
    var next = i + 1 < d.fleets.length ? '<a class="btn" href="' + fleetHref(d.fleets[i + 1]) + '">' + d.fleets[i + 1].robots + ' robots &rarr;</a>'
      : '<a class="btn" href="./bip.html">BIP model and traces &rarr;</a>';
    var figs = map(f.snapshots, function (s) {
      var type = fp.snapshotTypes[s.type] || { title: s.type, caption: '' };
      return '<figure><a href="' + esc(s.image) + '" target="_blank" rel="noopener"><img src="' + esc(s.image) + '" alt="' +
        f.robots + '-robot run at t = ' + esc(s.time) + ' s: ' + esc(stripTags(type.title)) + '" loading="lazy" width="1500" height="950"></a>' +
        '<figcaption><b><span class="t">t = ' + esc(s.time) + ' s</span>' + (s.title || type.title) + '</b>' + (s.caption || type.caption) + '</figcaption></figure>';
    });
    return pageHero('Case study &middot; ' + f.robots + ' robots', 'Deploying ' + f.robots + ' robots', fill(fp.lead, vars)) +
      section('<div>' + secHead('Steps', 'Deploy it') + steps([
          { title: 'Create the project', text: '<em>File &gt; New &gt; BRAIN-IoT Robot Project</em>, choose <em>BIP-driven warehouse example</em>, then <em>' + f.wizardExample + '</em>.' },
          { title: 'Check the scenario', text: 'The <em>Warehouse</em> page shows ' + f.robots + ' robots, ' + f.carts + ' carts and ' + f.requests + ' delivery requests, with <em>0 error(s)</em>.' },
          { title: 'Set the endpoints', text: 'Give each of the ' + f.robots + ' robots the host and port of its RB-1 REST API, or keep the simulator defaults. No mission is defined.' },
          { title: 'Generate', text: '<em>Generate BIP Model</em> writes a model with ' + f.components + ' components and ' + f.connectors + ' connectors.' },
          { title: 'Run and watch', text: '<em>Run BRAIN-IoT System</em>, then follow the floor plan as in the snapshots below.' }
        ]) + (f.notes && f.notes.length ? '<ul class="linklist" style="margin-top:1.5rem">' + map(f.notes, function (n) { return '<li>' + n + '</li>'; }) + '</ul>' : '') +
        '</div><div class="card"><h3>Expected results (simulation)</h3>' + kv([
          ['BIP components', f.components], ['BIP connectors', f.connectors], ['Requests delivered', f.requests + ' / ' + f.requests],
          ['Simulated time', r.simTime + ' s'], ['BIP interactions', r.interactions], ['Robot operations', r.operations],
          ['Distance driven', r.distance + ' m'], ['Door crossings', r.doorCrossings], ['Charging sessions', r.chargingSessions],
          ['Resource conflicts', r.conflicts], ['Outcome', r.outcome]
        ]) + '</div>', { wrapClass: 'split' }) +
      section(secHead('Execution snapshots', 'The run, step by step', fp.snapshotsIntro) + '<div class="timeline">' + figs + '</div>' +
        '<div class="pager">' + prev + next + '</div>', { band: true });
  };

  pages.bip = function (d) {
    var b = d.bip;
    return pageHero(b.eyebrow, b.title, b.lead, b.actions) +
      section(secHead('BIP code at Verimag', 'The BIP framework') + '<ul class="linklist">' + map(b.links, function (l) {
        return '<li><a href="' + esc(l.href) + '" target="_blank" rel="noopener">' + l.label + '</a><span>' + l.text + '</span></li>';
      }) + '</ul>') +
      section(secHead('Generated model', b.model.title, b.model.intro) + '<pre class="code"><code>' + esc(b.model.code) + '</code></pre>' +
        '<p class="caption">' + b.model.caption + '</p>', { band: true }) +
      section(secHead('PlantUML snapshot', b.sequence.title, b.sequence.intro) +
        '<div class="diagram"><a href="' + esc(b.sequence.link) + '" target="_blank" rel="noopener"><img src="' + esc(b.sequence.image) +
        '" alt="' + esc(b.sequence.alt) + '" loading="lazy"></a></div><p class="caption">' + b.sequence.caption + '</p>') +
      section(secHead('In the tool', 'Views used while a fleet runs') + '<div class="gallery">' + map(b.gallery, figure) + '</div>', { band: true });
  };

  pages.download = function (d) {
    var dl = d.download;
    return pageHero(dl.eyebrow, dl.title, dl.lead) +
      section(steps(dl.steps) + '<div class="notice" style="margin-top:2rem"><h3>' + dl.file.title + '</h3>' +
        kv(dl.file.details.map(function (x) { return [x.label, esc(x.value)]; })) +
        '<label style="display:flex;gap:0.6rem;align-items:flex-start;margin-top:0.5rem"><input type="checkbox" id="ack" style="margin-top:0.35rem"> <span>' +
        dl.acknowledgement + '</span></label><p><a class="btn primary" id="dl" href="' + esc(dl.file.href) + '" download aria-disabled="true">' +
        dl.button + '</a></p></div>');
  };

  // ------------------------------------------------------------------ chrome
  function navItems(d) {
    var out = [];
    d.nav.forEach(function (n) {
      if (n.fleets) d.fleets.forEach(function (f) { out.push({ label: f.robots + ' robots', href: fleetHref(f) }); });
      else out.push(n);
    });
    return out;
  }
  function header(d) {
    return '<div class="wrap"><a class="brand" href="./index.html">' + logo(d, 'brand-logo') + '<span>' + d.site.brand + '</span></a>' +
      '<nav class="nav" aria-label="Site">' + map(navItems(d), function (n) { return '<a href="' + esc(n.href) + '">' + n.label + '</a>'; }) + '</nav></div>';
  }
  function logo(d, cls) {
    var l = d.site.logo;
    return l && l.src ? '<span class="' + cls + '"><img src="' + esc(l.src) + '" alt="' + esc(l.alt || '') + '"></span>'
      : '<span class="mark" aria-hidden="true"></span>';
  }
  function setFavicon(href) {
    if (!href) return;
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.href = href;
  }
  function norm(h) { return String(h || '').replace(/^\.\//, ''); }
  function markNav(href) {
    var links = document.querySelectorAll('.nav a');
    for (var i = 0; i < links.length; i++) {
      if (norm(links[i].getAttribute('href')) === norm(href)) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
  }

  function wire() {
    var copy = document.getElementById('copy-bib');
    if (copy) copy.addEventListener('click', function () {
      var pre = document.getElementById('bibtex');
      function selectText() {
        var r = document.createRange(); r.selectNodeContents(pre);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        copy.textContent = 'Selected, press Ctrl+C';
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pre.textContent).then(function () { copy.textContent = 'Copied'; }, selectText);
      } else selectText();
      setTimeout(function () { copy.textContent = 'Copy BibTeX'; }, 2500);
    });
    var ack = document.getElementById('ack'), dl = document.getElementById('dl');
    if (ack && dl) {
      var sync = function () {
        var on = ack.checked;
        dl.style.opacity = on ? '1' : '.45'; dl.style.pointerEvents = on ? 'auto' : 'none';
        dl.setAttribute('aria-disabled', on ? 'false' : 'true');
      };
      ack.addEventListener('change', sync); sync();
    }
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  function render(d) {
    var page = document.body.getAttribute('data-page') || 'home';
    var titles = { tutorial: 'Deployment tutorial', bip: 'BIP model and traces', download: 'Download' };
    if (titles[page]) document.title = titles[page] + ' | ' + d.site.brand;
    document.getElementById('site-header').innerHTML = header(d);
    setFavicon(d.site.favicon);
    markNav(location.pathname.split('/').pop() || 'index.html');
    document.getElementById('app').innerHTML = (pages[page] || pages.home)(d);
    document.getElementById('site-footer').innerHTML = '<div class="wrap">' + map(d.site.footer, function (p) { return '<p>' + p + '</p>'; }) + '</div>';
    wire();
  }

  function fail(err) {
    document.getElementById('app').innerHTML = '<section><div class="wrap"><div class="notice"><h3>The site content could not be loaded</h3>' +
      '<p>This page reads its content from <code>' + DATA_URL + '</code>. ' +
      (location.protocol === 'file:' ? 'Browsers do not let a page opened from disk read that file: serve the folder instead, for example with <code>python3 -m http.server</code>, then open <code>http://localhost:8000</code>.'
        : 'Check that the file exists and is valid JSON (' + esc(err && err.message) + ').') + '</p></div></div></section>';
  }

  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(render)
    .catch(fail);
})();
