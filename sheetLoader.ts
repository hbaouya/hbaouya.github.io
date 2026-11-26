import { SHEET_CONFIG, TABS } from './sheetConfig';
import {
  ProfileDataSchema,
  Publication,
  TeachingExperience,
  ActivityItem,
  ReviewerActivity,
  InterviewSchema,
} from './types';

type Row = Record<string, string>;
type TabKey = keyof typeof TABS;

/** Columns a tab must have; used to make sure we read the right tab. */
const REQUIRED: Record<TabKey, string[]> = {
  profile: ['field', 'value'],
  emails: ['email', 'title'],
  biography: ['paragraph'],
  focusAreas: ['area'],
  pillars: ['title', 'icon', 'description'],
  interests: ['name', 'icon'],
  news: ['month', 'year', 'info'],
  publications: ['title', 'authors', 'type'],
  talks: ['title', 'event'],
  tools: ['name', 'description', 'link'],
  debates: ['date', 'title'],
  teaching: ['institution', 'course'],
  supervision: ['name', 'level', 'topic'],
  projects: ['name', 'duration'],
  activities: ['role', 'detail'],
  reviewers: ['publisher', 'journal'],
  interviews: ['id', 'title', 'intro'],
  interviewQuestions: ['interview_id', 'question', 'answer'],
  interviewGlance: ['interview_id', 'label', 'value'],
};

// ---------------------------------------------------------------- parsing

const normKey = (k: string) => k.trim().toLowerCase().replace(/\s+/g, '_');

/** Spreadsheet numbers such as 2026 can arrive as "2026.0". */
const clean = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  const s = String(v).trim();
  return /^\d+\.0+$/.test(s) ? s.replace(/\.0+$/, '') : s;
};

const normalizeRows = (raw: Record<string, unknown>[]): Row[] =>
  raw
    .map((r) => {
      const out: Row = {};
      Object.keys(r).forEach((k) => {
        if (k.trim()) out[normKey(k)] = clean(r[k]);
      });
      return out;
    })
    .filter((r) => Object.values(r).some((v) => v !== ''));

/** Small RFC 4180 CSV parser (quoted fields, "" escapes, newlines in cells). */
const parseCsv = (text: string): Record<string, string>[] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).map((r) => {
    const o: Record<string, string> = {};
    header.forEach((h, i) => (o[h] = r[i] ?? ''));
    return o;
  });
};

// ---------------------------------------------------------------- fetching

const fetchTab = async (tab: string): Promise<Row[]> => {
  const { googleSheetId, sheetdbApiId } = SHEET_CONFIG;
  let raw: Record<string, unknown>[];
  if (googleSheetId.trim()) {
    const url =
      `https://docs.google.com/spreadsheets/d/${googleSheetId.trim()}/gviz/tq` +
      `?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = parseCsv(await res.text());
  } else if (sheetdbApiId.trim()) {
    const url = `https://sheetdb.io/api/v1/${sheetdbApiId.trim()}?sheet=${encodeURIComponent(tab)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json)) throw new Error('unexpected response');
    raw = json;
  } else {
    return [];
  }
  return normalizeRows(raw);
};

/** Fetches every tab in parallel. A tab that fails or lacks its columns is left out. */
const fetchAllTabs = async (): Promise<Partial<Record<TabKey, Row[]>>> => {
  const keys = Object.keys(TABS) as TabKey[];
  const results = await Promise.allSettled(keys.map((k) => fetchTab(TABS[k])));
  const out: Partial<Record<TabKey, Row[]>> = {};
  results.forEach((r, i) => {
    const key = keys[i];
    if (r.status !== 'fulfilled') {
      console.warn(`[sheet] tab "${TABS[key]}" not loaded:`, r.reason);
      return;
    }
    const rows = r.value;
    if (!rows.length) return;
    const missing = REQUIRED[key].filter((c) => !(c in rows[0]));
    if (missing.length) {
      console.warn(`[sheet] tab "${TABS[key]}" ignored, missing columns: ${missing.join(', ')}`);
      return;
    }
    out[key] = rows;
  });
  return out;
};

// ---------------------------------------------------------------- mapping

const opt = (v: string | undefined) => (v ? v : undefined);
const splitList = (v: string | undefined) =>
  (v || '')
    .split(/[;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Groups rows by a key while keeping the order of first appearance. */
const groupBy = (rows: Row[], key: (r: Row) => string) => {
  const map = new Map<string, Row[]>();
  rows.forEach((r) => {
    const k = key(r);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(r);
  });
  return [...map.values()];
};

/**
 * Google Drive "share" links point to a viewer page, not to the image itself.
 * Turn them into a direct image address. Other links are kept as they are.
 */
export const toImageUrl = (url: string) => {
  const m =
    url.match(/drive\.google\.com\/file\/d\/([\w-]+)/) ||
    url.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([\w-]+)/);
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}` : url;
};

const PUB_TYPES = ['Journal', 'Conference', 'Workshop', 'Thesis'] as const;

/** Builds the site data from the sheet tabs, keeping `base` for anything not in the sheet. */
const buildData = (
  base: ProfileDataSchema,
  t: Partial<Record<TabKey, Row[]>>
): ProfileDataSchema => {
  const d: ProfileDataSchema = JSON.parse(JSON.stringify(base));

  if (t.profile) {
    const f: Record<string, string> = {};
    t.profile.forEach((r) => (f[normKey(r.field || '')] = r.value || ''));
    const has = (k: string) => k in f;
    if (has('name')) d.profile.name = f.name;
    if (has('title')) d.profile.title = f.title;
    if (has('image')) d.profile.image = f.image;
    if (has('location')) d.profile.location = f.location;
    if (has('affiliation')) d.profile.affiliation = f.affiliation;
    if (has('university_url')) d.profile.universityUrl = f.university_url;
    if (has('lab_name')) d.profile.labName = f.lab_name;
    if (has('lab_url')) d.profile.labUrl = f.lab_url;
    (['researchgate', 'linkedin', 'github', 'irit'] as const).forEach((s) => {
      if (has(s)) d.profile.socials[s] = f[s];
    });
    if (has('management_title')) {
      d.profile.managementRole = f.management_title
        ? {
            title: f.management_title,
            institution: f.management_institution || '',
            period: f.management_period || '',
            description: f.management_description || '',
          }
        : undefined;
    }
    if (has('activities_title')) d.activities.title = f.activities_title;
  }

  if (t.emails) d.profile.emails = t.emails.map((r) => ({ email: r.email, title: r.title }));
  if (t.biography) d.biography.paragraphs = t.biography.map((r) => r.paragraph).filter(Boolean);
  if (t.focusAreas) d.biography.focusAreas = t.focusAreas.map((r) => r.area).filter(Boolean);
  if (t.pillars)
    d.biography.pillars = t.pillars.map((r) => ({ title: r.title, icon: r.icon, description: r.description }));
  if (t.interests) d.biography.interests = t.interests.map((r) => ({ name: r.name, icon: r.icon }));

  if (t.news)
    d.news = t.news.map((r) => ({ month: r.month, year: r.year, text: r.info, link: opt(r.link) }));

  if (t.publications)
    d.publications = t.publications.map((r, i): Publication => {
      const type =
        PUB_TYPES.find((p) => p.toLowerCase() === (r.type || '').toLowerCase()) || 'Journal';
      const badges = splitList(r.badges);
      return {
        id: r.id || `pub${i + 1}`,
        title: r.title,
        authors: r.authors,
        venue: r.venue || '',
        date: r.date || '',
        type,
        link: opt(r.link),
        ...(badges.length ? { badges } : {}),
      };
    });

  if (t.tools)
    d.tools = t.tools.map((r) => {
      const tags = splitList((r.tags || '').replace(/,/g, ';'));
      return {
        name: r.name,
        description: r.description || '',
        link: opt(r.link),
        paper: opt(r.paper),
        paperLink: opt(r.paper_link),
        year: opt(r.year),
        ...(tags.length ? { tags } : {}),
      };
    });

  if (t.debates)
    d.debates = t.debates.map((r) => {
      const photos = splitList(r.photos).map(toImageUrl);
      return {
        date: r.date || '',
        title: r.title,
        type: opt(r.type),
        description: opt(r.description),
        opinion: opt(r.opinion),
        quote: opt(r.quote),
        author: opt(r.author),
        photoCaption: opt(r.photo_caption),
        link: opt(r.link),
        ...(photos.length ? { photos } : {}),
      };
    });

  if (t.talks)
    d.talks = t.talks.map((r, i) => ({
      id: r.id || `talk${i + 1}`,
      title: r.title,
      event: r.event,
      date: r.date || '',
      location: r.location || '',
      note: opt(r.note),
    }));

  if (t.teaching)
    d.teaching = groupBy(t.teaching, (r) => `${r.institution}|${r.role}`).map(
      (rows): TeachingExperience => ({
        institution: rows[0].institution,
        role: rows[0].role || '',
        period: rows[0].period || '',
        icon: rows[0].icon || 'fas fa-graduation-cap',
        courses: rows.filter((r) => r.course).map((r) => ({ name: r.course, level: r.level || '' })),
      })
    );

  if (t.supervision)
    d.supervision = t.supervision.map((r) => ({
      name: r.name,
      level: r.level,
      topic: r.topic,
      period: r.period || '',
      coSupervisors: opt(r.co_supervisors),
      status: opt(r.status),
    }));

  if (t.projects)
    d.projects = t.projects.map((r, i) => ({
      id: r.id || `p${i + 1}`,
      name: r.name,
      description: r.description || '',
      duration: r.duration,
      funding: opt(r.funding),
      role: opt(r.role),
      url: opt(r.url),
    }));

  if (t.activities)
    d.activities.items = groupBy(t.activities, (r) => r.role).map(
      (rows): ActivityItem => ({
        role: rows[0].role,
        icon: rows.find((r) => r.icon)?.icon || 'fas fa-users',
        url: opt(rows.find((r) => r.url)?.url),
        details: rows.map((r) => r.detail).filter(Boolean),
      })
    );

  if (t.reviewers)
    d.activities.reviewers = groupBy(t.reviewers, (r) => r.publisher).map(
      (rows): ReviewerActivity => ({
        publisher: rows[0].publisher,
        icon: rows.find((r) => r.icon)?.icon || 'fas fa-book-open',
        journals: rows.map((r) => r.journal).filter(Boolean),
      })
    );

  if (t.interviews) {
    const qs = t.interviewQuestions || [];
    const gl = t.interviewGlance || [];
    const old = new Map(base.interviews.map((iv) => [iv.id, iv]));
    d.interviews = t.interviews.map((r): InterviewSchema => {
      const myQs = qs.filter((q) => q.interview_id === r.id);
      const myGl = gl.filter((g) => g.interview_id === r.id);
      return {
        id: r.id,
        date: r.date || '',
        title: r.title,
        subtitle: opt(r.subtitle),
        excerpt: r.excerpt || '',
        quote: r.quote || '',
        image: opt(r.image),
        intro: r.intro,
        questions: t.interviewQuestions
          ? myQs.map((q) => ({ question: q.question, answer: q.answer }))
          : old.get(r.id)?.questions || [],
        at_a_glance: t.interviewGlance
          ? myGl.map((g) => ({ label: g.label, value: g.value }))
          : old.get(r.id)?.at_a_glance || [],
      };
    });
  }

  return d;
};

// ---------------------------------------------------------------- cache + entry point

const CACHE_KEY = 'sheet_content_cache_v1';

interface CacheEntry {
  savedAt: number;
  source: string;
  tabs: Partial<Record<TabKey, Row[]>>;
}

const sourceId = () => `${SHEET_CONFIG.googleSheetId.trim()}|${SHEET_CONFIG.sheetdbApiId.trim()}`;

const readCache = (): CacheEntry | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c: CacheEntry = JSON.parse(raw);
    return c.source === sourceId() ? c : null;
  } catch {
    return null;
  }
};

const writeCache = (tabs: Partial<Record<TabKey, Row[]>>) => {
  try {
    const entry: CacheEntry = { savedAt: Date.now(), source: sourceId(), tabs };
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    /* storage unavailable: ignore */
  }
};

const forceRefresh = () => {
  try {
    return new URLSearchParams(window.location.search).has('refresh');
  } catch {
    return false;
  }
};

/** Content from the browser cache, if any, so the page can show it instantly. */
export const loadCachedData = (base: ProfileDataSchema): ProfileDataSchema | null => {
  const c = readCache();
  return c && !forceRefresh() ? buildData(base, c.tabs) : null;
};

/**
 * Loads the content from the spreadsheet. Returns null when the cache is still
 * fresh or nothing could be loaded, in which case the page keeps what it shows.
 */
export const loadSheetData = async (base: ProfileDataSchema): Promise<ProfileDataSchema | null> => {
  const c = readCache();
  const fresh = c && Date.now() - c.savedAt < SHEET_CONFIG.cacheMinutes * 60_000;
  if (fresh && !forceRefresh()) return null;
  const tabs = await fetchAllTabs();
  if (!Object.keys(tabs).length) return null;
  writeCache(tabs);
  return buildData(base, tabs);
};
