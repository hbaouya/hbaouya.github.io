# Changes applied on top of your original page (academic-profile5)

## Content now comes from your Google Sheet
- sheetConfig.ts / sheetLoader.ts: every section (profile, biography, news, publications,
  talks, teaching, supervision, projects, service, interviews) is read from its own tab.
  data.json stays as the fallback.
- news.xlsx: the template with all 17 tabs + a README tab.

## Associate professor polish
- Sidebar: Program Director role under your title; e-mails stacked. Shows only LinkedIn
  (plus ResearchGate / IRIT page / GitHub if you fill them in the profile tab).
- Teaching page is now "Teaching & Supervision": Academic Responsibilities (program director),
  Student Supervision (supervision tab, hidden while empty), Courses Taught with position and period.
- Publications: "Selected Publications", your name in bold, optional "Paper" link,
  two 2026 papers from your news added, author lists normalized.
- Talks: "Venue" instead of "Hosting Institution"; July 2026 Concordia visit added.
- Projects: "Research Projects", "Principal Investigator" / "Technical Manager", no "N/A" funding.
- Activities renamed "Service"; strongest roles first; journal names corrected.
- News: uniform months, latest 6 shown with a "Show all" button; consistent wording.
- Biography in a more measured tone with a career paragraph.

## Technical
- Tailwind compiled at build time instead of the CDN; unused AI Studio importmap removed.
- Images moved to public/images so `npm run build` copies them into dist/.
- Better meta tags (search engines and link previews).

## Update 2026-11-25 (evening)
- New "Debates & Interviews" page (`debates` tab): date, title, type, text, photos (several per row, click to enlarge), optional link.
- New "Tools & Software" page next to Publications (`tools` tab): name, description, link, related paper, tags, year.
- Both pages appear in the menu as soon as their tab has a row.
- Text slightly smaller across the site (15px base instead of 16px; biography text reduced).
- Sidebar: location centered, university line links to the university home page, new SOCRATESS lab button (profile tab: university_url, lab_name, lab_url).

## Update 2026-11-25 (night)
- "Debates & Interviews" is now "Debates & Opinion", the last item of the menu.
- Newspaper opinion-page style: section masthead with double rule, small label above each article, large serif headline, italic summary, byline with date, large lead photo with caption, serif text with drop cap, optional pull quote, "Continue reading" after 3 paragraphs.
- `debates` tab: new columns opinion, quote, photo_caption, author (the tab keeps its name so your sheet keeps working).
