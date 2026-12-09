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

## Versions

- `site.version` is shown next to the title (`v2.0`). `site.banner` (optional) shows a yellow bar above the menu:
  the archived copy uses it to point to the current version.
- `home.whatsNew` is the "What's new" block of the home page, with a link to the previous version.
- `site.versions` lists every version (id, status, date, summary, links to its home, tutorial and download). It drives the version switcher on Tutorial and Download and the versions table on Home and Download. Keep the list identical in `data/site.json` and `v1/data/site.json`, with `./` paths in the first and `../` paths in the second.
- `download.files` holds one card per downloadable version (title, href, details, button, tutorial link); one acknowledgement checkbox unlocks all buttons.
- `tutorial.versionNote` is the box at the top of the tutorial that says which version it covers.
- The folder `v1/` is a frozen copy of version 1.0 (its own `data/site.json`, images and update site). To archive
  2.0 later, copy the site into `v2/` the same way, add a `site.banner` to its JSON, and link it from `whatsNew` and
  `download.previous`.

## Student labs

`students.html` is rendered from `students`: an introduction (`intro`, with an example and screenshots), the set-up
steps (`setup`), the labs (`labs`: tasks, optional code, questions and a collapsible teacher's solution with its
files and answers) and the table of built-in steps (`reference`). The lab files themselves are in `assets/labs/`
(`lab1.feature`, `lab2.feature`, `LabSteps.java`) with the validation report of the solutions.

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

## Testing page and example projects

- `testing.html` renders `testing` from `data/site.json`: a hero, an optional table of contents (`toc`) and `sections`.
- Each section has `id`, `eyebrow`, `title`, `intro` and a list of `blocks`. Block types: `p` (`text`), `list` (`items`: strings or `{title, text}`), `steps` (`items`: `{title, text}`), `code` (`name`, `text`, optional `href`), `notice` (`title`, `text`), `table` (`title`, `head`, `rows`, `codeFirst` shows the first column as code), `gallery` (`items` as in other galleries) and `projects` (`items`: `{name, text, facts, href, file, size}`).
- The example projects are in `assets/projects/*.zip`. Each one is an Eclipse project: import it with File > Import > Existing Projects into Workspace > Select archive file. To add a project, put its zip there and add an item to the `projects` block.

## Three versions (since 8 December 2026)

- The root of the site is version **3.0** (STRIDE security). `v2/` is the archived 2.0 site, `v1/` the archived 1.0 site. Each has its own `data/site.json`; all three share the same `assets/app.js` and `assets/style.css` (copy them into `v1/assets/` and `v2/assets/` after a change).
- `site.versions` (in each site.json) lists the three versions with their tutorials (`docs`: HTML page and PDF), demonstrations, source and update site. It drives the version switcher, the versions table and the root page `versions.html`.
- Root-only pages: `security.html` (key `security`), `doc.html?d=<id>` (key `docs`: the 9 security tutorials and the security reference, converted from the Markdown of the 3.0 delivery), `demos.html` (key `demos`: fleet runs and the 35 security scenarios parsed from `assets/security/security-test-report.txt`) and `versions.html` (key `versionsPage`).
- Downloads: `assets/download/` (3.0), `v2/assets/download/` (2.0), `v1/assets/download/` (1.0); each version has an update site and a source archive. The Download page of the root offers all three.
- PDFs: `assets/pdf/3.0-*.pdf`, `v2/assets/pdf/2.0-*.pdf`, `v1/assets/pdf/1.0-*.pdf`. They are printed from the HTML pages (print styles at the end of style.css); after changing a page, print it again to PDF (any browser: Print > Save as PDF, A4) and replace the file.

## Attack demonstrations and HTML files (8 December 2026)

- `attacks.html` renders `attackDemos`: without parameter the matrix of the 14 techniques (defence off and on) on 2, 4, 6 and 8 robots; `attacks.html?robots=N` the runs of one fleet, the six attackers at once and what each attack did. `fleets[].runs` and `fleets[].combined` are measured runs of version 3.0 (one attacker per run, deterministic simulation); `fleets[].baseline` is the run without attacker.
- Every entry of `site.versions[].docs` (and of `docs`) has `file`: a self-contained HTML file in `assets/html/` (or `v2/assets/html/`, `v1/assets/html/`) with its styles and images inside and no script, so it opens without the site. The Versions page lists it next to the PDF.
- `tools/merge_attacks.py` adds the attack data, the menu entry, the rows of the Demonstrations page and the `file` fields; `tools/render_docs.py` writes the HTML files (and with `--pdf` prints the PDFs, every `<details>` open) for the documents of `tools/docs.json`. It needs Google Chrome or Chromium:

```
python3 tools/render_docs.py                 # every HTML file
python3 tools/render_docs.py --pdf attacks   # HTML file and PDF of the pages whose URL contains "attacks"
```

## Getting started and labs (TP) (8 December 2026)

- `start.html` renders `start`: the guide for beginners (what the tool is, which version to choose, installing Java 17 and Eclipse, the first run, how to work with the Eclipse sources, a learning path, a glossary and a FAQ). Each section is a list of the usual blocks (`p`, `html`, `list`, `steps`, `code`, `notice`, `table`).
- `labs.html` renders `labs`: the table of the 13 labs (TP 1-2 for version 1.0, TP 3-4 for 2.0, TP 5-13 for the 3.0 security tutorials) with their goal, time, page, PDF and offline HTML file.
- `tp.html?id=<id>` renders one lab of `tps` (`v1-tp1`, `v1-tp2`, `v2-lab1`, `v2-lab2`). TP 5 to 13 are the security tutorials of `doc.html?d=sec-00..08`. The teacher's answers are in `solution` (folded on the page, printed at the end of the PDF); `solutionNote` is the short text of the table.
- `tools/build_start.py` wrote these three keys, the menu entries and the docs entries of `site.versions`; after editing a lab by hand, do not run it again (it would overwrite your change). Regenerate the files with `python3 tools/render_docs.py --pdf tp.html` (or `start`, `labs`).

## Step definitions and test results (9 December 2026)

- **Every Gherkin example is followed by its step definitions.** `assets/app.js` finds every Gherkin block of a page (a `<pre>` with `Feature:`/`Scenario:` or `Given/When/Then` lines) and adds a *Step definitions* table under it: each step, its Cucumber annotation, the Java method, the file and line, and the code of the method. The definitions come from `assets/steps/index.json` (3.0) and `v2/assets/steps/index.json` (2.0); Java blocks of the same page (for example `MySteps.java` on the Testing page) count too. A step without definition is shown in red. You do not have to do anything when you add a Gherkin example to the JSON: the table appears by itself.
- `tools/step_defs.py` writes `assets/steps/` (index.json and the Java files), `assets/features/` (the .feature files shown on `steps.html`), and adds to every example project zip of `assets/projects/` the file `features/STEP-DEFINITIONS.md` and a read-only copy of the built-in step classes in `features/step-definitions/` (not compiled; only `features/steps/` is). It reports every step of the site without a definition. Run it again after changing a step class:

```
python3 tools/step_defs.py --src3 <3.0 framework sources> --src2 <2.0 framework sources> \
    --projects3 <exported 3.0 example projects> --projects2 <exported 2.0 example projects>
```

- `steps.html` (key `stepsPage`, in the 3.0 and 2.0 sites): how a step reaches its Java method, every definition by class, and the feature files of the examples with their step definitions.
- `tests.html` (key `testsPage`, root site; menu *Test results* in all three versions): how each version was tested, the summary table and the screenshots of `assets/img/tests/`. `tools/build_tests_page.py --log1 --log2 --log3` rewrites it from the Maven logs of the source builds.

## Download code (9 December 2026)

The download buttons of the three Download pages stay locked until the visitor types the **code of the day**:
`md5("brainiot" + DDMMYYYY)`, the date in Paris time. Today's and yesterday's codes are accepted.

- Get the code to send: `python3 tools/code_du_jour.py` (today) or `python3 tools/code_du_jour.py 24122026`.
  Without the script: `echo -n brainiot24122026 | md5sum` (Linux/macOS: `md5 -s brainiot24122026`).
- Texts of the box: `download.gate` in each site.json (title, text, button, messages, email subject and body).
- The "Request a code by email" button writes to `contact.email`. While that value is still a `[placeholder]`,
  the button points to the Contact section instead.
- This is a soft gate: the rule and the file names are readable in the page source, so it keeps casual
  visitors out but does not protect the files. Real protection needs a server or encrypted archives.
