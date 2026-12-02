# Editing the website

All the content of the site is in **`data/site.json`**. The HTML pages are generic shells: `assets/app.js`
reads the JSON in the browser and renders the page. To change the site, edit the JSON (and add images if
needed), then commit and push. No HTML change is needed.

## Files

| File | Role |
|---|---|
| `data/site.json` | All texts, links, figures, results, citation, contact and download details |
| `index.html`, `tutorial.html`, `fleet.html`, `bip.html`, `download.html` | Shells. Each one only says which page it is (`<body data-page="...">`) |
| `assets/app.js` | Renders the pages from the JSON |
| `assets/style.css` | Styles (light and dark) |
| `assets/img/...` | Snapshots, diagrams, screenshots |
| `assets/download/...` | The Eclipse update site archive |

## Common changes

- **Contact details.** In `contact`, replace `[affiliation]`, `[email address]` and `[personal page]`. A value that
  is still in `[brackets]` is shown as a placeholder. An email address becomes a `mailto:` link, and a value starting
  with `https://` becomes a link.
- **Results of a fleet.** In `fleets`, edit the entry whose `robots` matches (`results.simTime`, `results.conflicts`, ...).
  The tutorial table and the fleet page both read these values.
- **Add a fleet size (for example 10 robots).** Add an entry to `fleets` with the same fields as the others, and put
  its snapshots in `assets/img/runs/`. The menu, the home page cards, the tutorial table and the page
  `fleet.html?robots=10` appear automatically.
- **Snapshots.** Each fleet lists `snapshots` with a `type` (`start`, `collect`, `door`, `unload`, `end`), a `time` in
  seconds and an `image`. The title and caption of each type are in `fleetPage.snapshotTypes`. A snapshot can override
  them with its own `title` and `caption`.
- **New version of the tool.** Put the archive in `assets/download/` and update `download.file.href` and
  `download.file.details` (file name, size, SHA-256: `sha256sum <file>`).
- **Logo and favicon.** `site.logo.src` (header and home page) and `site.favicon` point to the BRAIN-IoT logo in
  `assets/brand/`, taken from the framework's plug-in icons. Remove `site.logo` to show no logo.
- **Menu.** `nav` lists the menu entries. The entry `{"fleets": true}` expands to one entry per fleet.

Text fields can contain simple HTML: `<a href="...">`, `<em>`, `<strong>`, `<code>`. Characters such as `&` and `<`
must be written `&amp;` and `&lt;` when they are meant as text. Keep the file valid JSON: check it with
`python3 -m json.tool data/site.json`.

## Paths

Every link and file reference starts with `./` (in the HTML shells, in `assets/app.js` and in `data/site.json`), so the
site works from any subdirectory, for example `https://example.org/monsite/robots/`. Keep the `./` prefix when you add
images or links to the JSON. Never start a path with `/`.

## Previewing locally

Browsers do not let a page opened from disk (`file://`) read `data/site.json`. Serve the folder instead:

```
python3 -m http.server
```

then open http://localhost:8000. On GitHub Pages the site works as is.
