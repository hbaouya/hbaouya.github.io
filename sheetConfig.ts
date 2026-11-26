/**
 * Where the website reads its content from.
 *
 * The site always starts with the content of data.json, then replaces each
 * section with the matching tab of the spreadsheet as soon as it is loaded.
 * If a tab is missing, empty or cannot be read, that section keeps data.json.
 *
 * Two ways to read the spreadsheet (the first one that is filled in is used):
 *
 *  1. googleSheetId  - reads the Google Sheet directly (free, no request limit).
 *     The sheet must be shared as "Anyone with the link: Viewer".
 *     The ID is the long part of the URL:
 *     https://docs.google.com/spreadsheets/d/<THIS_PART>/edit
 *
 *  2. sheetdbApiId   - reads the sheet through SheetDB (https://sheetdb.io),
 *     the service the site already used for the news. Note that the free
 *     SheetDB plan has a monthly request limit, and the site makes one
 *     request per tab, so option 1 is recommended.
 */
export const SHEET_CONFIG = {
  googleSheetId: '1yQlxIFmVFCrpYhdrHWPtzuJmyl0pjlzuYZK_OEt3jqM', // your Google Sheet (must be shared: Anyone with the link, Viewer)
  sheetdbApiId: '5hn4w7q8omlhy',

  // How long a visitor's browser keeps the loaded content before asking again.
  // Add ?refresh to the address (e.g. https://hbaouya.github.io/?refresh) to
  // bypass it and see your latest edits immediately.
  cacheMinutes: 30,
};

/** Names of the tabs in the spreadsheet (must match exactly, lowercase). */
export const TABS = {
  profile: 'profile',
  emails: 'emails',
  biography: 'biography',
  focusAreas: 'focus_areas',
  pillars: 'pillars',
  interests: 'interests',
  news: 'news',
  publications: 'publications',
  tools: 'tools',
  debates: 'debates',
  talks: 'talks',
  teaching: 'teaching',
  supervision: 'supervision',
  projects: 'projects',
  activities: 'activities',
  reviewers: 'reviewers',
  interviews: 'interviews',
  interviewQuestions: 'interview_questions',
  interviewGlance: 'interview_glance',
} as const;
