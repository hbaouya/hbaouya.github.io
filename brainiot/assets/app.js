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
      whatsNew(h.whatsNew) +
      (h.versions ? section(secHead(h.versions.eyebrow, h.versions.title, h.versions.intro) + versionsTable(d), { id: 'versions' }) : '') +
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

  // optional "what's new" block: version, list of changes, link to the previous version
  function whatsNew(w) {
    if (!w) return '';
    return section(secHead(w.eyebrow, w.title, w.intro) + '<div class="split"><ul class="linklist">' +
      map(w.items, function (it) { return '<li>' + it.title + '<span>' + it.text + '</span></li>'; }) + '</ul>' +
      (w.previous ? '<div class="card"><h3>' + w.previous.title + '</h3><p>' + w.previous.text + '</p><p>' + btn(w.previous.link) + '</p></div>' : '') +
      '</div>', { id: 'whats-new', band: true });
  }
  // versions: site.versions = [{id,label,date,status,summary,home,tutorial,download}]
  function versionSwitch(d, key) {
    var vs = d.site.versions; if (!vs || !vs.length) return '';
    return '<nav class="vswitch" aria-label="Version">' + map(vs, function (v) {
      var cur = v.id === d.site.version;
      return '<a href="' + esc(v[key] || v.home) + '"' + (cur ? ' aria-current="page"' : '') + '><b>Version ' + esc(v.id) + '</b><span>' + v.status + '</span></a>';
    }) + '</nav>';
  }
  function versionsTable(d) {
    var vs = d.site.versions; if (!vs || !vs.length) return '';
    return '<div class="table-scroll"><table class="versions"><thead><tr><th>Version</th><th>Released</th><th>What it does</th><th>Tutorial</th><th>Download</th><th>Website</th></tr></thead><tbody>' +
      map(vs, function (v) {
        return '<tr' + (v.id === d.site.version ? ' class="cur"' : '') + '><td><b>' + esc(v.id) + '</b> <span class="muted">' + v.status + '</span></td><td>' + esc(v.date) + '</td>' +
          '<td style="white-space:normal">' + v.summary + '</td><td><a href="' + esc(v.tutorial) + '">Tutorial ' + esc(v.id) + '</a></td>' +
          '<td><a href="' + esc(v.download) + '">Download ' + esc(v.id) + '</a></td><td><a href="' + esc(v.home) + '">Site ' + esc(v.id) + '</a></td></tr>';
      }) + '</tbody></table></div>';
  }
  function code(c) {
    return '<div class="codefile">' + (c.name ? '<div class="codefile-head"><span>' + esc(c.name) + '</span>' +
      (c.href ? '<a href="' + esc(c.href) + '" download>Download</a>' : '') + '</div>' : '') +
      '<pre class="code"><code>' + esc(c.text) + '</code></pre></div>';
  }

  // generic content blocks, used by the Testing page: {type: p|list|steps|code|table|notice|gallery|projects}
  function block(b) {
    switch (b.type) {
      case 'p': return '<div class="prose"><p>' + b.text + '</p></div>';
      case 'html': return '<article class="doc">' + b.text + '</article>';
      case 'list': return '<ul class="linklist">' + map(b.items, function (it) {
        return typeof it === 'string' ? '<li>' + it + '</li>' : '<li>' + it.title + '<span>' + it.text + '</span></li>';
      }) + '</ul>';
      case 'steps': return steps(b.items);
      case 'code': return code(b);
      case 'notice': return '<div class="notice">' + (b.title ? '<h3>' + b.title + '</h3>' : '') + '<p>' + b.text + '</p></div>';
      case 'gallery': return '<div class="gallery">' + map(b.items, figure) + '</div>';
      case 'table': return (b.title ? '<h3 class="tbl-title">' + b.title + '</h3>' : '') +
        '<div class="table-scroll"><table class="doc"><thead><tr>' + map(b.head, function (h) { return '<th>' + h + '</th>'; }) + '</tr></thead><tbody>' +
        map(b.rows, function (r) {
          return '<tr>' + r.map(function (c, k) { return '<td>' + (k === 0 && b.codeFirst ? '<code>' + esc(c) + '</code>' : c) + '</td>'; }).join('') + '</tr>';
        }) + '</tbody></table></div>';
      case 'projects': return '<div class="proj-grid">' + map(b.items, function (pr) {
        return '<div class="proj">' + '<h3>' + esc(pr.name) + '</h3><p>' + pr.text + '</p>' +
          (pr.facts ? '<p class="facts">' + map(pr.facts, function (f) { return '<span><b>' + f.label + '</b> ' + f.value + '</span>'; }) + '</p>' : '') +
          (pr.stepdefs ? '<p class="sd-note">' + pr.stepdefs + '</p>' : '') +
          '<p class="dl-actions"><a class="btn primary" href="' + esc(pr.href) + '" download>Download ' + esc(pr.file) + '</a>' +
          (pr.size ? ' <span class="muted">' + esc(pr.size) + '</span>' : '') + '</p></div>';
      }) + '</div>';
    }
    return '';
  }

  pages.testing = function (d) {
    var t = d.testing;
    return pageHero(t.eyebrow, t.title, t.lead, t.actions) +
      (t.toc ? '<nav class="toc wrap" aria-label="On this page">' + map(t.toc, function (x) { return '<a href="#' + x.id + '">' + x.label + '</a>'; }) + '</nav>' : '') +
      map(t.sections, function (sec, i) {
        return section(secHead(sec.eyebrow, sec.title, sec.intro) + '<div class="blocks">' + map(sec.blocks, block) + '</div>', { id: sec.id, band: i % 2 === 1 });
      });
  };

  // ---------------------------------------------------------------- version 3.0 pages
  function stride(letters) {
    return map(String(letters || '').split(''), function (l) { return '<span class="st st-' + l + '">' + l + '</span>'; });
  }
  function verdict(v) { return '<span class="vd vd-' + esc(String(v).toLowerCase().replace(/\s+/g, '-')) + '">' + esc(v) + '</span>'; }
  function pdfLink(href) { return href ? '<a class="pdf" href="' + esc(href) + '" download>PDF</a>' : ''; }

  pages.security = function (d) {
    var s = d.security;
    return pageHero(s.eyebrow, s.title, s.lead, s.actions) +
      map(s.sections, function (sec, i) {
        return section(secHead(sec.eyebrow, sec.title, sec.intro) + '<div class="blocks">' + map(sec.blocks, block) + '</div>', { id: sec.id, band: i % 2 === 1 });
      });
  };

  // one document (tutorial or reference) rendered from data/site.json: doc.html?d=<id>
  pages.doc = function (d) {
    var id = new URLSearchParams(location.search).get('d'), x = d.docs[id];
    if (!x) return pageHero('Document', 'Not found', 'No document "' + esc(id) + '". See <a href="./versions.html">Versions and documentation</a>.');
    document.title = stripTags(x.title) + ' | ' + d.site.brand;
    var nav = '<p class="doc-nav">' + (x.prev ? '<a href="./doc.html?d=' + x.prev + '">&larr; ' + d.docs[x.prev].short + '</a>' : '<span></span>') +
      (x.next ? '<a href="./doc.html?d=' + x.next + '">' + d.docs[x.next].short + ' &rarr;</a>' : '') + '</p>';
    return pageHero(x.eyebrow, x.title, x.lead, [{ label: 'Download as PDF', href: x.pdf, primary: true, download: true }, { label: 'Download as HTML file', href: x.file, download: true }, { label: 'All security tutorials', href: './security.html#tutorials' }]) +
      section('<article class="doc">' + x.html + '</article>' + nav);
  };

  pages.demos = function (d) {
    var m = d.demos;
    var cov = '<div class="table-scroll"><table class="doc"><thead><tr><th>Threat</th><th>Scenarios</th><th>Landed</th><th>Blocked</th><th>Detected</th><th>Techniques</th></tr></thead><tbody>' +
      map(m.coverage, function (c) {
        return '<tr><td>' + stride(c.letter) + ' ' + esc(c.name) + '</td><td class="num">' + c.scenarios + '</td><td class="num">' + c.landed + '</td><td class="num">' + c.blocked +
          '</td><td class="num">' + c.detected + '</td><td>' + esc(c.techniques) + '</td></tr>';
      }) + '</tbody></table></div>';
    var n = 0;
    var feats = map(m.features, function (f) {
      return '<div class="demo-feature" id="' + esc(f.id) + '"><h3>' + esc(f.title) + '</h3><p class="muted"><code>' + esc(f.file) + '</code> &middot; ' + f.scenarios.length + ' scenario(s)' +
        (f.source ? ' &middot; <a href="#src-' + esc(f.id) + '" onclick="document.getElementById(\'src-' + esc(f.id) + '\').open=true">Gherkin source</a>' : '') + '</p>' +
        '<div class="table-scroll"><table class="doc demo"><thead><tr><th>#</th><th>Scenario</th><th>Robots</th><th>Threats</th><th>Attackers and verdicts</th><th>Defences on</th><th>Run</th><th>Result</th></tr></thead><tbody>' +
        map(f.scenarios, function (s) {
          n++;
          var att = s.attackers.length ? map(s.attackers, function (a) {
            return '<div class="att">' + stride(a.threat) + ' <b>' + esc(a.id) + '</b> ' + esc(a.technique) + ' on ' + esc(a.target) + ': ' + verdict(a.verdict) + ' <span class="muted">(' + a.strikes + ' strike' + (a.strikes === 1 ? '' : 's') + ')</span></div>';
          }) : '<span class="muted">none (reference run)</span>';
          return '<tr><td class="num">' + n + '</td><td>' + esc(s.name) + '</td><td class="num">' + (s.robots || '') + '</td><td>' + (s.threats ? stride(s.threats) : '-') + '</td><td>' + att +
            '</td><td>' + (s.defencesOn.length ? esc(s.defencesOn.join(', ')) : '<span class="muted">none</span>') + '</td><td>' +
            (s.run ? s.run.ticks + ' ticks (' + s.run.seconds + ' s), ' + s.run.interactions + ' BIP interactions, ' + esc(s.run.outcome) : '') + '</td><td>' + verdict(s.verdict) + '</td></tr>' +
            '<tr class="demo-more"><td></td><td colspan="7"><details><summary>Details: ' + (s.violations.length ? s.violations.length + ' security violation(s), ' : '') + s.steps.length + ' steps and what they observed</summary>' +
            (s.violations.length ? '<p><b>Security violations observed</b></p><ul class="viol">' + map(s.violations, function (v) { return '<li>' + esc(v) + '</li>'; }) + '</ul>' : '') +
            '<ol class="steplog">' + map(s.steps, function (st) {
              return '<li><span class="vd vd-' + (st.status === 'OK' ? 'passed' : 'failed') + '">' + esc(st.status) + '</span> <code>' + esc(st.text) + '</code>' +
                (st.notes.length ? '<ul>' + map(st.notes, function (x) { return '<li>' + esc(x) + '</li>'; }) + '</ul>' : '') + '</li>';
            }) + '</ol></details></td></tr>';
        }) + '</tbody></table></div>' +
        (f.source ? '<details class="solution" id="src-' + esc(f.id) + '"><summary>Gherkin source of ' + esc(f.file) + '</summary><div class="solution-body">' + code({ name: f.file, text: f.source }) + '</div></details>' : '') + '</div>';
    });
    var fleetRows = map(m.fleets, function (r) {
      return '<tr><td>' + esc(r.version) + '</td><td><a href="' + esc(r.href) + '">' + r.robots + ' robots</a></td><td class="num">' + r.robots + '</td><td class="num">0</td><td class="num">0</td><td class="num">' + r.carts + '</td><td class="num">' + r.orders +
        '</td><td class="num">' + r.simTime + '</td><td class="num">' + r.deliveriesPerMin + '</td><td class="num">' + r.conflicts + '</td><td class="num">' + r.doors + '</td><td class="num">' + r.charges + '</td><td>' + pdfLink(r.pdf) + (r.attacks ? ' <a href="' + esc(r.attacks) + '">attacks</a>' : '') + '</td></tr>';
    });
    return pageHero(m.eyebrow, m.title, m.lead, m.actions) +
      section(secHead('At a glance', 'Every demonstration', m.summaryIntro) + '<div class="table-scroll"><table class="doc"><thead><tr><th>Version</th><th>Demonstrations</th><th>Robots</th><th>STRIDE threats</th><th>Attackers</th><th>Attacks (strikes)</th><th>Result</th></tr></thead><tbody>' +
        map(m.summary, function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }) + '</tbody></table></div>', { id: 'summary' }) +
      section(secHead('Versions 1.0, 2.0 and 3.0', 'Fleet deployments: 2, 4, 6 and 8 robots', m.fleetIntro) +
        '<div class="table-scroll"><table class="doc"><thead><tr><th>Version</th><th>Demo</th><th>Robots</th><th>Threats</th><th>Attacks</th><th>Carts</th><th>Orders</th><th>Sim. time (s)</th><th>Deliveries/min</th><th>Conflicts</th><th>Door crossings</th><th>Charges</th><th>PDF</th></tr></thead><tbody>' +
        fleetRows + '</tbody></table></div><p class="caption">' + m.fleetCaption + '</p>', { id: 'fleets', band: true }) +
      section(secHead('Version 3.0', 'STRIDE coverage', m.coverageIntro) + cov, { id: 'coverage' }) +
      section(secHead('Version 3.0', 'Security demonstrations, scenario by scenario', m.featuresIntro) + feats, { id: 'security', band: true });
  };

  // demonstrations of the 14 attack techniques for 2 to 8 robots (version 3.0)
  function verdictTag(v) { return v ? verdict(v) : ''; }
  pages.attacks = function (d) {
    var a = d.attackDemos, want = parseInt(new URLSearchParams(location.search).get('robots') || '', 10);
    var fleet = null;
    a.fleets.forEach(function (f) { if (f.robots === want) fleet = f; });
    var links = '<div class="fleet-links">' + map(a.fleets, function (f) {
      return '<a class="fleet-link" href="./attacks.html?robots=' + f.robots + '"><span class="big">' + f.robots + ' <small>robots</small></span><p>' +
        f.runs.length + ' attack runs, baseline ' + f.baseline.seconds + ' s, ' + f.landed + ' landed without defence, ' + f.stopped + ' stopped with it.</p></a>';
    }) + '</div>';
    if (!fleet) {
      document.title = 'Attack demonstrations | ' + d.site.brand;
      var head = '<tr><th>STRIDE</th><th>Technique</th><th>Defence</th>' + map(a.fleets, function (f) { return '<th>' + f.robots + ' robots<br><span class="muted">off / on</span></th>'; }) + '</tr>';
      var rows = map(a.techniques, function (t) {
        return '<tr><td><b>' + esc(t.stride) + '</b> ' + esc(t.strideTitle) + '</td><td><code>' + esc(t.name) + '</code></td><td>' + esc(t.defence) + '</td>' +
          map(a.fleets, function (f) {
            var off = null, on = null;
            f.runs.forEach(function (r) { if (r.technique === t.name) { if (r.defenceOn) on = r; else off = r; } });
            return '<td>' + (off ? verdictTag(off.verdict) + (off.delayPct ? ' <span class="muted">' + (off.delayPct > 0 ? '+' : '') + off.delayPct + ' %</span>' : '') : '') +
              '<br>' + (on ? verdictTag(on.verdict) : '') + '</td>';
          }) + '</tr>';
      });
      return pageHero(a.eyebrow, a.title, a.lead, a.actions) +
        section(secHead('Fleets', 'Choose a fleet size', a.fleetsIntro) + links) +
        section(secHead('All runs', 'Verdict of every technique, without and with its defence', a.matrixIntro) +
          '<div class="table-scroll"><table class="doc attack-matrix"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="caption">' + a.matrixCaption + '</p>', { band: true }) +
        section(secHead('How to reproduce', 'Run them yourself') + '<div class="blocks">' + map(a.reproduce, block) + '</div>');
    }
    document.title = 'Attacks on ' + fleet.robots + ' robots | ' + d.site.brand;
    var b = fleet.baseline;
    var tbl = '<div class="table-scroll"><table class="doc attack-runs"><thead><tr><th>Technique</th><th>Attacker &rarr; target</th><th>Defence</th><th>Verdict</th><th>Strikes</th><th>Time (s)</th><th>Delay</th><th>BIP inter&shy;actions</th><th>Viola&shy;tions</th><th>Orders</th></tr></thead><tbody>' +
      map(fleet.runs, function (r) {
        return '<tr><td><b>' + esc(r.stride) + '</b> <a href="#' + esc(r.technique) + '"><code>' + esc(r.technique) + '</code></a></td><td>' + esc(r.attacker) + ' &rarr; ' + esc(r.target || '-') + '</td>' +
          '<td>' + esc(r.defence) + ' <b>' + (r.defenceOn ? 'on' : 'off') + '</b></td><td>' + verdictTag(r.verdict) + '</td><td class="num">' + r.strikes + '</td><td class="num">' + r.seconds +
          '</td><td class="num">' + (r.delayPct > 0 ? '+' : '') + r.delayPct + ' %</td><td class="num">' + r.bipInteractions + '</td><td class="num">' + r.violationCount + '</td><td class="num">' + r.ordersDone + ' / ' + r.orders + '</td></tr>';
      }) + '</tbody></table></div>';
    var cards = map(a.techniques, function (t) {
      var rs = fleet.runs.filter(function (r) { return r.technique === t.name; });
      return '<div class="tut" id="' + esc(t.name) + '"><h4>' + esc(t.stride) + ' &middot; <code>' + esc(t.name) + '</code></h4><p>' + t.description + '</p>' +
        map(rs, function (r) {
          return '<p><b>Defence ' + esc(r.defence) + ' ' + (r.defenceOn ? 'on' : 'off') + ':</b> ' + verdictTag(r.verdict) + ' ' + r.strikes + ' strike(s), ' + r.seconds + ' s, outcome ' + esc(r.outcome) + '</p>' +
            (r.effects.length ? '<ul class="small">' + map(r.effects, function (e) { return '<li>' + esc(e) + '</li>'; }) + '</ul>' : '<p class="muted small">The window of the technique never opened: no strike.</p>') +
            (r.violations.length ? '<p class="small"><b>Security violations</b></p><ul class="small">' + map(r.violations, function (v) { return '<li>' + esc(v) + '</li>'; }) + '</ul>' : '') +
            (r.observed ? '<p class="small">The attacker learned ' + r.observed + ' item(s).</p>' : '') +
            (r.opsWithoutPrincipal ? '<p class="small">' + r.opsWithoutPrincipal + ' runtime operation(s) without a principal.</p>' : '') +
            (r.chainBreak >= 0 ? '<p class="small">Hash chain of the trace broken at entry ' + r.chainBreak + '.</p>' : '');
        }) + '</div>';
    });
    var comb = map(fleet.combined, function (r) {
      return '<div class="tut"><h4>Six attackers, ' + (r.defenceOn ? 'every defence on' : 'no defence') + '</h4>' +
        '<p>' + map(Object.keys(r.verdicts), function (k) { return '<code>' + esc(k) + '</code> ' + verdictTag(r.verdicts[k]); }) + '</p>' +
        '<p>' + r.seconds + ' s simulated (' + (r.delayPct > 0 ? '+' : '') + r.delayPct + ' %), ' + r.bipInteractions + ' BIP interactions, ' + r.ordersDone + ' / ' + r.orders + ' orders done, outcome ' + esc(r.outcome) + '.</p>' +
        (r.violations.length ? '<ul class="small">' + map(r.violations, function (v) { return '<li>' + esc(v) + '</li>'; }) + '</ul>' : '<p class="small">No security violation.</p>') + '</div>';
    });
    var idx = 0; a.fleets.forEach(function (f, k) { if (f === fleet) idx = k; });
    var prev = idx > 0 ? '<a class="btn" href="./attacks.html?robots=' + a.fleets[idx - 1].robots + '">&larr; ' + a.fleets[idx - 1].robots + ' robots</a>' : '<a class="btn" href="./attacks.html">&larr; All fleets</a>';
    var next = idx + 1 < a.fleets.length ? '<a class="btn" href="./attacks.html?robots=' + a.fleets[idx + 1].robots + '">' + a.fleets[idx + 1].robots + ' robots &rarr;</a>' : '<a class="btn" href="./attacks.html">All fleets &rarr;</a>';
    return pageHero('Demonstration 3.0 &middot; ' + fleet.robots + ' robots', 'STRIDE attacks on ' + fleet.robots + ' robots',
        fill(a.fleetLead, { robots: fleet.robots, seconds: b.seconds, interactions: b.bipInteractions, orders: b.orders }),
        [{ label: 'Download as PDF', href: fleet.pdf, download: true }, { label: 'Download as HTML file', href: fleet.html, download: true }, { label: 'All fleets', href: './attacks.html' }]) +
      section(secHead('Results', 'Every technique, without and with its defence', a.tableIntro) + tbl) +
      section(secHead('Several attackers', 'One attacker per STRIDE threat at once') + '<div class="tut-grid">' + comb + '</div>', { band: true }) +
      section(secHead('Details', 'What each attack did') + '<div class="tut-grid">' + cards + '</div>') +
      section('<div class="pager">' + prev + next + '</div>', { band: true });
  };

  // every version: tutorials (HTML and PDF), demonstrations, sources and update site
  pages.versions = function (d) {
    var v = d.versionsPage;
    return pageHero(v.eyebrow, v.title, v.lead) +
      map(d.site.versions, function (x, i) {
        return section(secHead(x.status, 'Version ' + esc(x.id) + ' <span class="muted">' + esc(x.date) + '</span>', x.summary) +
          '<div class="table-scroll"><table class="doc"><thead><tr><th>Tutorial or guide</th><th>Read online</th><th>PDF</th><th>HTML file</th></tr></thead><tbody>' +
          map(x.docs, function (t) { return '<tr><td>' + t.title + '</td><td><a href="' + esc(t.html) + '">HTML page</a></td><td>' + pdfLink(t.pdf) + (t.pages ? ' <span class="muted">' + t.pages + '</span>' : '') + '</td><td>' + (t.file ? '<a class="pdf" href="' + esc(t.file) + '" download>HTML</a>' : '') + '</td></tr>'; }) +
          '</tbody></table></div>' +
          '<div class="kvs">' + kv([['Demonstrations', x.demos], ['Eclipse source code', x.source], ['Eclipse update site', x.updatesite], ['Website of this version', '<a href="' + esc(x.home) + '">' + esc(x.home) + '</a>']]) + '</div>',
          { id: 'v' + x.id.replace('.', '-'), band: i % 2 === 1 });
      }) + section('<div class="notice"><h3>Downloads</h3><p>' + v.downloadNote + '</p></div>');
  };

  // generic page made of sections of blocks (Getting started)
  function sectionsPage(t) {
    return pageHero(t.eyebrow, t.title, t.lead, t.actions) +
      (t.toc ? '<nav class="toc wrap" aria-label="On this page">' + map(t.toc, function (x) { return '<a href="#' + x.id + '">' + x.label + '</a>'; }) + '</nav>' : '') +
      map(t.sections, function (sec, i) {
        return section(secHead(sec.eyebrow, sec.title, sec.intro) + '<div class="blocks">' + map(sec.blocks, block) + '</div>', { id: sec.id, band: i % 2 === 1 });
      });
  }
  pages.start = function (d) { return sectionsPage(d.start); };
  pages.tests = function (d) { return sectionsPage(d.testsPage); };

  // one lab (TP): tp.html?id=<id>
  function labBody(l) {
    function task(t) { return '<li><h3>' + t.title + '</h3><p>' + t.text + '</p>' + (t.code ? code(t.code) : '') + '</li>'; }
    return (l.facts ? '<p class="facts">' + map(l.facts, function (f) { return '<span><b>' + f.label + '</b> ' + f.value + '</span>'; }) + '</p>' : '') +
      (l.before ? '<div class="notice" style="margin:1.5rem 0"><h3>Before you start</h3><p>' + l.before + '</p></div>' : '') +
      '<ol class="steps lab-steps">' + map(l.tasks, task) + '</ol>' +
      (l.table ? block(l.table) : '') +
      (l.questions ? '<div class="notice" style="margin-top:2rem"><h3>Questions</h3><ol class="questions">' + map(l.questions, function (q) { return '<li>' + q + '</li>'; }) + '</ol></div>' : '') +
      (l.solution ? '<details class="solution"><summary>' + l.solution.title + '</summary><div class="solution-body"><p>' + l.solution.intro + '</p>' +
        map(l.solution.files || [], code) + (l.solution.answers ? '<h3>Answers</h3><ol class="questions">' +
        map(l.solution.answers, function (q) { return '<li>' + q + '</li>'; }) + '</ol>' : '') + '</div></details>' : '');
  }
  pages.tp = function (d) {
    var id = new URLSearchParams(location.search).get('id'), l = d.tps[id];
    if (!l) return pageHero('Labs', 'Not found', 'No lab "' + esc(id) + '". See <a href="./labs.html">all labs</a>.');
    document.title = stripTags(l.title) + ' | ' + d.site.brand;
    return pageHero(l.eyebrow, l.title, l.goal, [{ label: 'Download as PDF', href: l.pdf, primary: true, download: true },
      { label: 'Offline HTML file', href: l.file, download: true }, { label: 'All labs', href: './labs.html' }]) + section(labBody(l));
  };
  pages.labs = function (d) {
    var L = d.labs;
    return pageHero(L.eyebrow, L.title, L.lead, L.actions) +
      section(secHead('How the labs work', L.how.title, L.how.text) + '<ul class="linklist">' + map(L.how.items, function (x) { return '<li>' + x.title + '<span>' + x.text + '</span></li>'; }) + '</ul>', { id: 'how' }) +
      map(L.versions, function (v, i) {
        return section(secHead(v.eyebrow, v.title, v.intro) + '<div class="table-scroll"><table class="doc labs"><thead><tr><th>Lab</th><th>Goal</th><th>Time</th><th>Solution</th><th>Read</th><th>PDF</th><th>Offline HTML</th></tr></thead><tbody>' +
          map(v.items, function (x) {
            return '<tr><td><b>' + x.code + '</b> ' + x.title + '</td><td>' + x.goal + '</td><td>' + x.time + '</td><td>' + x.solution + '</td><td><a href="' + esc(x.html) + '">HTML page</a></td><td>' +
              pdfLink(x.pdf) + '</td><td>' + (x.file ? '<a href="' + esc(x.file) + '" download>HTML file</a>' : '') + '</td></tr>';
          }) + '</tbody></table></div>', { id: v.id, band: i % 2 === 0 });
      });
  };

  // student labs: introduction, setup, labs with tasks, questions and a collapsible solution
  pages.students = function (d) {
    var s = d.students;
    function task(t) {
      return '<li><h3>' + t.title + '</h3><p>' + t.text + '</p>' + (t.code ? code(t.code) : '') + '</li>';
    }
    var labs = map(s.labs, function (l, i) {
      return section('<div class="sec-head"><p class="eyebrow">' + l.eyebrow + '</p><h2>' + l.title + '</h2>' +
        '<p>' + l.goal + '</p></div>' +
        (l.facts ? '<p class="facts">' + map(l.facts, function (f) { return '<span><b>' + f.label + '</b> ' + f.value + '</span>'; }) + '</p>' : '') +
        '<ol class="steps lab-steps">' + map(l.tasks, task) + '</ol>' +
        (l.questions ? '<div class="notice" style="margin-top:2rem"><h3>Questions</h3><ol class="questions">' +
          map(l.questions, function (q) { return '<li>' + q + '</li>'; }) + '</ol></div>' : '') +
        (l.solution ? '<details class="solution"><summary>' + l.solution.title + '</summary><div class="solution-body"><p>' + l.solution.intro + '</p>' +
          map(l.solution.files, code) + (l.solution.answers ? '<h3>Answers</h3><ol class="questions">' +
          map(l.solution.answers, function (q) { return '<li>' + q + '</li>'; }) + '</ol>' : '') + '</div></details>' : ''),
        { id: l.id, band: i % 2 === 0 });
    });
    return pageHero(s.eyebrow, s.title, s.lead, s.actions) +
      section(secHead(s.intro.eyebrow, s.intro.title, s.intro.text) + '<div class="prose">' +
        map(s.intro.paragraphs, function (p) { return '<p>' + p + '</p>'; }) + '</div>' +
        (s.intro.example ? code(s.intro.example) : '') +
        (s.intro.gallery ? '<div class="gallery" style="margin-top:1.5rem">' + map(s.intro.gallery, figure) + '</div>' : ''), { id: 'intro' }) +
      section(secHead('Before the labs', s.setup.title, s.setup.text) + steps(s.setup.steps), { id: 'setup', band: true }) +
      labs +
      (s.reference ? section(secHead('Reference', s.reference.title, s.reference.text) +
        '<div class="table-scroll"><table><thead><tr><th>Step</th><th>What it does</th></tr></thead><tbody>' +
        map(s.reference.rows, function (r) { return '<tr><td><code>' + esc(r[0]) + '</code></td><td style="white-space:normal">' + r[1] + '</td></tr>'; }) +
        '</tbody></table></div>', { id: 'reference', band: s.labs.length % 2 === 0 }) : '');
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
    return pageHero(t.eyebrow, t.title, t.lead + versionSwitch(d, 'tutorial')) +
      (t.versionNote ? section('<div class="notice">' + t.versionNote + '</div>') : '') +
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
    var dl = d.download, files = dl.files || [dl.file];
    return pageHero(dl.eyebrow, dl.title, dl.lead + versionSwitch(d, 'download')) +
      section(steps(dl.steps) +
        gateBox(d) +
        '<div class="dl-grid">' + map(files, function (f) {
          return '<div class="notice dl-card' + (f.current ? ' cur' : '') + '"><h3>' + f.title + '</h3>' + (f.text ? '<p>' + f.text + '</p>' : '') +
            kv(f.details.map(function (x) { return [x.label, esc(x.value)]; })) +
            '<p class="dl-actions">' + (f.buttons || [{ label: f.button || dl.button, href: f.href }]).map(function (b, k) {
              return '<a class="btn' + (k === 0 ? ' primary' : '') + ' dl" data-href="' + esc(b.href) + '" download aria-disabled="true">' + b.label + '</a>';
            }).join(' ') +
            (f.tutorial ? ' <a class="btn" href="' + esc(f.tutorial) + '">' + (f.tutorialLabel || 'Tutorial') + '</a>' : '') + '</p></div>';
        }) + '</div>') +
      (d.site.versions && d.site.versions.length > 1 ? section(secHead('Versions', 'All versions at a glance') + versionsTable(d), { band: true }) : '');
  };

  // ------------------------------------------------------------------ download code
  // The code of the day is md5("brainiot" + DDMMYYYY), date in Paris time; yesterday's code is accepted too.
  // This is a soft gate: a static page cannot hide its files from someone who reads its source.
  function md5(str) {
    function add(x, y) { var l = (x & 0xffff) + (y & 0xffff); return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xffff); }
    function rol(n, c) { return (n << c) | (n >>> (32 - c)); }
    function cmn(q, a, b, x, s, t) { return add(rol(add(add(a, q), add(x, t)), s), b); }
    function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
    function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
    function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
    var bytes = unescape(encodeURIComponent(str)), n = bytes.length, x = [], i;
    for (i = 0; i < n; i++) x[i >> 2] |= bytes.charCodeAt(i) << ((i % 4) * 8);
    x[n >> 2] |= 0x80 << ((n % 4) * 8);
    var len = (((n + 8) >> 6) + 1) * 16; for (i = 0; i < len; i++) x[i] = x[i] | 0;
    x[len - 2] = n * 8;
    var a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
    var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    var K = []; for (i = 0; i < 64; i++) K[i] = (Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    for (var o = 0; o < len; o += 16) {
      var A = a, B = b, C = c, D = d, f, g, t;
      for (i = 0; i < 64; i++) {
        var r = i >> 4;
        if (r === 0) { f = ff; g = i; } else if (r === 1) { f = gg; g = (5 * i + 1) % 16; }
        else if (r === 2) { f = hh; g = (3 * i + 5) % 16; } else { f = ii; g = (7 * i) % 16; }
        t = f(a, b, c, d, x[o + g], S[r * 4 + (i % 4)], K[i]);
        a = d; d = c; c = b; b = t;
      }
      a = add(a, A); b = add(b, B); c = add(c, C); d = add(d, D);
    }
    return [a, b, c, d].map(function (w) {
      var h = ''; for (var j = 0; j < 4; j++) h += ('0' + ((w >>> (j * 8)) & 255).toString(16)).slice(-2); return h;
    }).join('');
  }
  function parisDate(ms) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return p.day + p.month + p.year;
  }
  function validCodes() {
    var now = Date.now();
    return [parisDate(now), parisDate(now - 86400000)].map(function (dt) { return md5('brainiot' + dt); });
  }
  function gateBox(d) {
    var g = d.download.gate || {}, c = d.contact || {}, email = c.email && !/^\s*\[/.test(c.email) ? c.email : '';
    var req = email
      ? '<a class="btn" href="mailto:' + esc(email) + '?subject=' + encodeURIComponent(g.requestSubject || 'Download code request') +
        '&amp;body=' + encodeURIComponent(g.requestBody || '') + '">' + (g.request || 'Request a code by email') + '</a>'
      : '<a class="btn" href="' + esc(g.contactHref || './index.html#contact') + '">' + (g.request || 'Request a code by email') + '</a>';
    return '<div class="notice gate" id="gate"><h3>' + (g.title || 'Access code') + '</h3><p>' + (g.text || '') + '</p>' +
      '<form class="gate-form" id="gate-form" autocomplete="off"><label for="gate-code">' + (g.label || 'Code of the day') + '</label>' +
      '<input id="gate-code" type="text" spellcheck="false" autocapitalize="off" placeholder="' + esc(g.placeholder || '') + '">' +
      '<button class="btn primary" type="submit">' + (g.button || 'Unlock') + '</button>' + req + '</form>' +
      '<p class="gate-msg" id="gate-msg" role="status" aria-live="polite"></p></div>';
  }
  function wireGate(d) {
    var form = document.getElementById('gate-form'), dls = document.querySelectorAll('a.dl');
    if (!form || !dls.length) return;
    var g = d.download.gate || {}, msg = document.getElementById('gate-msg'), input = document.getElementById('gate-code');
    function set(on) {
      Array.prototype.forEach.call(dls, function (a) {
        if (on) a.setAttribute('href', a.getAttribute('data-href')); else a.removeAttribute('href');
        a.style.opacity = on ? '1' : '.45'; a.style.pointerEvents = on ? 'auto' : 'none';
        a.setAttribute('aria-disabled', on ? 'false' : 'true');
      });
      document.getElementById('gate').classList.toggle('open', on);
    }
    var saved = null; try { saved = sessionStorage.getItem('brainiot-code'); } catch (e) {}
    set(!!saved && validCodes().indexOf(saved) >= 0);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.replace(/\s+/g, '').toLowerCase(), ok = validCodes().indexOf(v) >= 0;
      set(ok);
      msg.textContent = ok ? (g.ok || 'Code accepted: the downloads are unlocked.') : (g.bad || 'This code is not valid today.');
      msg.className = 'gate-msg ' + (ok ? 'ok' : 'bad');
      try { if (ok) sessionStorage.setItem('brainiot-code', v); } catch (e2) {}
    });
  }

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
    return (d.site.banner ? '<div class="banner"><div class="wrap">' + d.site.banner + '</div></div>' : '') +
      '<div class="wrap"><a class="brand" href="./index.html">' + logo(d, 'brand-logo') + '<span>' + d.site.brand + '</span>' +
      (d.site.version ? '<span class="ver">v' + esc(d.site.version) + '</span>' : '') + '</a>' +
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
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }


  // ---- step definitions: every Gherkin block of a page is followed by the Java methods that run its steps ----
  var STEP_LINE = /^\s*(Given|When|Then|And|But|\*)\s+(.*\S)\s*$/;
  function isGherkin(t) {
    return /^\s*(Feature|Scenario|Scenario Outline|Background|Rule|Examples):/m.test(t) ||
      t.split('\n').some(function (l) { return /^\s*(Given|When|Then)\s/.test(l); });
  }
  function gherkinSteps(t) {
    var lines = t.split('\n'), ex = {}, res = [];
    lines.forEach(function (l, n) {
      if (/^\s*Examples:/.test(l)) {
        var rows = lines.slice(n + 1, n + 4).filter(function (r) { return /^\s*\|/.test(r); });
        if (rows.length >= 2) {
          var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); };
          var h = cells(rows[0]), v = cells(rows[1]);
          h.forEach(function (k, i) { ex[k] = v[i]; });
        }
      }
    });
    lines.forEach(function (l, n) {
      var m = STEP_LINE.exec(l);
      if (m && !/^\s*#/.test(l)) res.push({ line: n + 1, kw: m[1], raw: m[2], text: m[2].replace(/<(\w+)>/g, function (a, k) { return ex[k] != null ? ex[k] : a; }) });
    });
    return res;
  }
  function exprToRe(expr) {
    var P = { 'int': '(-?\\d+)', 'float': '(-?\\d+(?:\\.\\d+)?)', 'double': '(-?\\d+(?:\\.\\d+)?)', 'long': '(-?\\d+)', 'word': '([^\\s]+)', 'string': '("[^"]*"|\'[^\']*\')', '': '(.*)' };
    var q = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var out = '', lit = '';
    var flush = function () { out += lit.split(/(\s+)/).map(function (w) { return /\S\/\S/.test(w) ? '(?:' + w.split('/').map(q).join('|') + ')' : q(w); }).join(''); lit = ''; };
    for (var i = 0; i < expr.length; i++) {
      var c = expr[i], j;
      if (c === '{') { j = expr.indexOf('}', i); flush(); out += P[expr.slice(i + 1, j)] || '(.*)'; i = j; }
      else if (c === '(') { j = expr.indexOf(')', i); flush(); out += '(?:' + q(expr.slice(i + 1, j)) + ')?'; i = j; }
      else lit += c;
    }
    flush();
    return '^' + out + '$';
  }
  // step definitions written in a Java code block of the page itself (examples of the Testing page)
  function pageDefs(root) {
    var defs = [];
    Array.prototype.forEach.call(root.querySelectorAll('.codefile'), function (cf) {
      var pre = cf.querySelector('pre'); if (!pre) return;
      var t = pre.textContent; if (!/class\s/.test(t) || !/@(Given|When|Then)\("/.test(t)) return;
      var name = (cf.querySelector('.codefile-head span') || {}).textContent || 'this page';
      var lines = t.split('\n');
      lines.forEach(function (l, n) {
        var m = /^\s*@(Given|When|Then|And|But)\(\s*"((?:[^"\\]|\\.)*)"\s*\)/.exec(l); if (!m) return;
        var k = n + 1; while (k < lines.length && /^\s*@/.test(lines[k])) k++;
        var depth = 0, started = false, body = [];
        for (var q = n; q < lines.length; q++) {
          body.push(lines[q]);
          if (q >= k) { depth += (lines[q].match(/{/g) || []).length - (lines[q].match(/}/g) || []).length; started = started || lines[q].indexOf('{') >= 0; if (started && depth <= 0) break; }
        }
        var mm = /(\w+)\s*\(/.exec(lines[k] || '');
        var expr = m[2].replace(/\\"/g, '"');
        defs.push({ kw: m[1], expr: expr, re: exprToRe(expr), cls: name.split('/').pop().replace(/\.java.*$/, ''), method: mm ? mm[1] : '?', file: '#', fileLabel: name, line: n + 1, code: body.join('\n'), origin: 'page' });
      });
    });
    return defs;
  }
  function originLabel(o) { return o === 'builtin' ? 'built-in step of the framework' : o === 'project' ? 'step of the example projects (features/steps/)' : 'defined on this page'; }
  function stepPanel(steps, defs) {
    var used = [], rows = map(steps, function (s) {
      var hit = null;
      for (var i = 0; i < defs.length && !hit; i++) if (defs[i].rx.test(s.text)) hit = defs[i];
      var cell;
      if (hit) {
        if (used.indexOf(hit) < 0) used.push(hit);
        cell = '<code>@' + esc(hit.kw) + '("' + esc(hit.expr) + '")</code><br><span class="sd-m">' + esc(hit.cls) + '.' + esc(hit.method) + '()</span> ' +
          (hit.origin === 'page' ? '<span class="muted">' + esc(hit.fileLabel) + '</span>' : '<a href="' + esc(hit.file) + '" target="_blank" rel="noopener">' + esc(hit.file.split('/').pop()) + ':' + hit.line + '</a>') +
          ' <span class="sd-o sd-' + hit.origin + '">' + (hit.origin === 'builtin' ? 'built-in' : hit.origin === 'project' ? 'project' : 'this page') + '</span>';
      } else if (/^\.\.\.|^…/.test(s.raw)) {
        cell = '<span class="muted">placeholder of the exercise: you write this step</span>';
      } else {
        cell = '<span class="sd-none">no definition: write it in <code>features/steps/</code> (Lab 2)</span>';
      }
      return '<tr><td class="sd-l">' + s.line + '</td><td class="sd-s"><b>' + esc(s.kw) + '</b> ' + esc(s.raw) + '</td><td class="sd-d">' + cell + '</td></tr>';
    });
    var n = steps.length, ok = steps.filter(function (s) { return defs.some(function (d) { return d.rx.test(s.text); }); }).length;
    return '<div class="stepdefs"><div class="sd-head"><h4>Step definitions</h4><span>' + n + ' step' + (n > 1 ? 's' : '') + ', ' + ok + ' defined, ' + used.length + ' Java method' + (used.length > 1 ? 's' : '') + '</span>' +
      '<a href="./steps.html">All step definitions</a></div>' +
      '<div class="table-scroll"><table class="sd"><thead><tr><th>Line</th><th>Step</th><th>Java step definition</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (used.length ? '<details class="sd-code"><summary>Java code of the ' + used.length + ' method' + (used.length > 1 ? 's' : '') + '</summary>' + map(used, function (u) {
        return '<div class="sd-meth"><p><b>' + esc(u.cls) + '.' + esc(u.method) + '()</b> <span class="muted">' + originLabel(u.origin) + (u.origin === 'page' ? '' : ', ' + esc(u.file.split('/').pop()) + ' line ' + u.line) + '</span></p><pre class="code"><code>' + esc(u.code) + '</code></pre></div>';
      }) + '</details>' : '') + '</div>';
  }
  function attachStepDefs(index) {
    var app = document.getElementById('app');
    if (!index || !index.definitions) return;
    var defs = pageDefs(app).concat(index.definitions);
    defs.forEach(function (d) { try { d.rx = new RegExp(d.re); } catch (e) { d.rx = /$^/; } });
    Array.prototype.forEach.call(app.querySelectorAll('pre'), function (pre) {
      if (pre.closest('.stepdefs') || pre.getAttribute('data-sd')) return;
      var t = pre.textContent; if (!isGherkin(t)) return;
      var steps = gherkinSteps(t); if (!steps.length) return;
      pre.setAttribute('data-sd', '1');
      var host = pre.closest('.codefile') || pre;
      host.insertAdjacentHTML('afterend', stepPanel(steps, defs));
    });
  }

  pages.steps = function (d) {
    var t = d.stepsPage, idx = STEPS || { definitions: [], features: [] };
    var byCls = {};
    idx.definitions.forEach(function (x) { (byCls[x.cls] = byCls[x.cls] || []).push(x); });
    var classes = Object.keys(byCls);
    return pageHero(t.eyebrow, t.title, t.lead, t.actions) +
      section(secHead(t.howTitle, t.howHeading, t.howIntro) + '<div class="blocks">' + map(t.how, block) + '</div>') +
      section(secHead('Reference', 'Every step definition of version ' + esc(idx.version || d.site.version), idx.definitions.length + ' step definitions in ' + classes.length + ' Java classes. Open a class to read its code.') +
        map(classes, function (c) {
          var l = byCls[c];
          return '<details class="sd-class"><summary><b>' + esc(c) + '</b> <span class="muted">' + l.length + ' steps, ' + originLabel(l[0].origin) + '</span> <a href="' + esc(l[0].file) + '" target="_blank" rel="noopener">' + esc(c) + '.java</a></summary>' +
            '<div class="table-scroll"><table class="sd"><thead><tr><th>Annotation</th><th>Method</th><th>Line</th></tr></thead><tbody>' + map(l, function (x) {
              return '<tr><td><code>@' + esc(x.kw) + '("' + esc(x.expr) + '")</code></td><td>' + esc(x.sig) + '</td><td><a href="' + esc(x.file) + '" target="_blank" rel="noopener">' + x.line + '</a></td></tr>';
            }) + '</tbody></table></div></details>';
        })) +
      section(secHead('Examples', t.featuresHeading, t.featuresIntro) + '<div id="sd-features" class="blocks">' + map(idx.features, function (f) {
        return '<div class="codefile" data-feature="' + esc(f.file) + '"><div class="codefile-head"><span>' + esc(f.name) + '</span><a href="' + esc(f.file) + '" download>Download</a></div><pre class="code"><code>Loading ' + esc(f.name) + '…</code></pre></div>';
      }) + '</div>');
  };
  function loadFeatures(index) {
    var boxes = document.querySelectorAll('[data-feature]');
    return Promise.all(Array.prototype.map.call(boxes, function (b) {
      return fetch(b.getAttribute('data-feature')).then(function (r) { return r.text(); }).then(function (t) { b.querySelector('code').textContent = t; });
    })).then(function () { attachStepDefs(index); });
  }

  function render(d) {
    var page = document.body.getAttribute('data-page') || 'home';
    var titles = { tutorial: 'Deployment tutorial', bip: 'BIP model and traces', download: 'Download', students: 'Student labs', testing: 'Testing with Gherkin', security: 'Security (STRIDE)', demos: 'Demonstrations', versions: 'Versions and documentation', start: 'Getting started', labs: 'Labs (TP)', steps: 'Step definitions', tests: 'Test results' };
    if (titles[page]) document.title = titles[page] + ' | ' + d.site.brand;
    document.getElementById('site-header').innerHTML = header(d);
    setFavicon(d.site.favicon);
    markNav(location.pathname.split('/').pop() || 'index.html');
    document.getElementById('app').innerHTML = (pages[page] || pages.home)(d);
    document.getElementById('site-footer').innerHTML = '<div class="wrap">' + map(d.site.footer, function (p) { return '<p>' + p + '</p>'; }) + '</div>';
    wire(); if (page === 'download') wireGate(d);
    if (document.querySelector('[data-feature]')) loadFeatures(STEPS); else attachStepDefs(STEPS);
  }

  function fail(err) {
    document.getElementById('app').innerHTML = '<section><div class="wrap"><div class="notice"><h3>The site content could not be loaded</h3>' +
      '<p>This page reads its content from <code>' + DATA_URL + '</code>. ' +
      (location.protocol === 'file:' ? 'Browsers do not let a page opened from disk read that file: serve the folder instead, for example with <code>python3 -m http.server</code>, then open <code>http://localhost:8000</code>.'
        : 'Check that the file exists and is valid JSON (' + esc(err && err.message) + ').') + '</p></div></div></section>';
  }

  var STEPS = null;
  Promise.all([
    fetch(DATA_URL, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
    fetch('./assets/steps/index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (a) { STEPS = a[1]; render(a[0]); })
    .catch(fail);
})();
