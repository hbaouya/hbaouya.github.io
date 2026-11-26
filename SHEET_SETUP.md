# Content from Google Sheets

The site shows the content of `data.json` instantly, then replaces each section with
the matching tab of your Google Sheet. If a tab is missing, has the wrong header row,
or the sheet can't be reached, that section keeps `data.json`.

The sheet is already connected in `sheetConfig.ts`:
https://docs.google.com/spreadsheets/d/1yQlxIFmVFCrpYhdrHWPtzuJmyl0pjlzuYZK_OEt3jqM

## 1. Prepare the sheet (once)
1. Make sure it is shared as "Anyone with the link: Viewer".
2. Import the tabs of `news.xlsx` into it: File > Import > Upload `news.xlsx` >
   "Replace spreadsheet" (or "Insert new sheet(s)" and delete the old tabs).
   Tab names and header rows (row 1) must stay exactly as they are.
3. Keep cells as plain text (Format > Number > Plain text) so years and dates are read correctly.

## 2. Build and publish
```
npm install
npm run build      # creates dist/ (index.html, assets, images)
npm run deploy     # publishes dist/ to GitHub Pages (gh-pages)
```
Or upload the content of `dist/` to your hosting.

You only need to rebuild when the code changes. Content edits in the sheet appear
on the live site by themselves.

## Editing
Visitors see changes within 30 minutes (browser cache). To check right away, open the
site with `?refresh`, e.g. `https://hbaouya.github.io/?refresh`.
The README tab of the sheet explains each tab.

## Photos in the debates tab (Debates & Opinion page)
Put one or more image links in the `photos` cell, separated by `;` or line breaks (Alt+Enter).
- Google Drive: upload the photo, share it as "Anyone with the link", paste the share link.
- Or put the file in `public/images/` of the site and write `images/name.jpg` (needs a rebuild).
