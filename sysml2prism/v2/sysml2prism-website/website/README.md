# SysML2PRISM website

Static site for GitHub Pages. Publish this folder as the root of a repository (for example `hbaouya/sysml2prism`) and enable *Settings › Pages › Deploy from branch › main / (root)*.

- `index.html` – the page (no build step, no Jekyll: `.nojekyll` is included)
- `assets/img/` – screenshots and the ACC animation GIF
- `update-site/` – the unzipped p2 repository, so Eclipse can install from `https://<user>.github.io/<repo>/update-site/`
- `downloads/` – update-site zip, source zip, ACC PRISM model and HTML animation player
- `src/page.html` – the same page without the document wrapper (used for the preview)

The update-site URL shown on the page is computed from the Pages address at load time.
