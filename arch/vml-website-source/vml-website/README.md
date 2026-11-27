# VML website: documentation and Eclipse update site

React (Vite) site for **VML (Vulnerability By Design)**: documentation, tutorial with annotated
screenshots, example projects, publications, and a download hub that also serves the Eclipse
update site (p2 repository) used in *Help > Install New Software*.

## What is where

| Path | Content |
| --- | --- |
| `public/data.json` | **Editable data**: project version, maintainer, publications, downloads, links. Fetched at run time, so it can also be edited directly on the deployed site without rebuilding. |
| `public/updates/` | The p2 repository (Eclipse update site). Served as `https://<user>.github.io/<repo>/updates/`. |
| `public/downloads/` | Offline update-site archive, example projects, and the developer source archive `cwe-emft-updated.zip` (without `.git`). |
| `public/screens/` | Eclipse screenshots used by the documentation. |
| `src/pages/` | Pages: Home, Download, Tutorial, User guide, Examples, Source code, Publications, About. |
| `scripts/prepare_update_site.py` | Refreshes `public/updates/` and `public/downloads/` from a new update-site zip. |
| `.github/workflows/deploy.yml` | Optional GitHub Actions deployment. |

## Configuration

Nothing is required for GitHub Pages:

* The build uses relative paths (`base: './'` in `vite.config.js`), so it works at
  `https://<user>.github.io/<repo>/` whatever the repository name.
* The update-site URL shown on the site is computed from the page address
  (`<site>/updates/`). To force another one (for example a custom domain), set
  `site.updateSiteUrl` in `public/data.json`.

Optional fields in `public/data.json`: `maintainer.email`, `maintainer.url`,
and `publications[].doi` / `url`.

## Develop and build (Node 18+)

```
npm install
npm run dev        # http://localhost:5173
npm run build      # writes dist/
npm run preview    # serves dist/
```

## Publish on GitHub Pages

Option A, no build on GitHub (simplest):

1. Create a public repository, e.g. `vml`.
2. Upload the **content** of `dist/` (from `vml-website-dist.zip`) to the root of the `main`
   branch, including the hidden file `.nojekyll`. Every file is under 25 MB, so the
   *Add file > Upload files* page of GitHub works; `git push` works too.
3. *Settings > Pages > Build and deployment*: Source *Deploy from a branch*, branch `main`,
   folder `/ (root)`. After a minute the site is at `https://<user>.github.io/vml/` and the
   update site at `https://<user>.github.io/vml/updates/`.

Option B, build on GitHub:

1. Push this folder (the source) to the `main` branch of a repository.
2. *Settings > Pages > Build and deployment*: Source *GitHub Actions*. The workflow in
   `.github/workflows/deploy.yml` builds and publishes at every push.

Check the update site: in Eclipse 2024-12, *Help > Install New Software… > Add…*, paste
`https://<user>.github.io/<repo>/updates/`; *Vulnerability By Design* must be listed.

## Release a new plugin version

```
python3 scripts/prepare_update_site.py path/to/vml-update-site-X.Y.Z.zip path/to/vml-examples.zip path/to/cwe-emft-updated.zip
```

It replaces `public/updates/`, adds p2 references to the Eclipse 2024-12 release site (so Xtext
and Sirius are found automatically), writes `public/downloads/vml-update-site-X.Y.Z.zip`, and
copies the examples and the source archive (dropping `.git`, `target/` and `bin/`). Then update `project.version` and the download file names in
`public/data.json`, rebuild and publish.
