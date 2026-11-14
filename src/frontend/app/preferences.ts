import { useSyncExternalStore } from 'react';
import { readPreferences, writePreferences } from '../../backend/storage/preferencesStorage';
import { clampSize, HEX_COLOR, INK } from '../notespace/editor/drawing/drawing';
import { normalizeExportSettings, type ExportSettings } from '../notespace/export/exportSettings';
import { isColorClass, type ColorClass } from '../notespace/editor/format/colors';
import type { ScreenId } from './screens';
import type { NoteMode, PageLayout, PageSize } from '../../shared/types/note';

/* App-wide preferences that apply to every note and screen; the backend saves them. */
/* System follows the computer's light or dark mode. */
export type Theme = 'light' | 'dark' | 'system';

/* How tightly the app's frame is laid out (sidebar, tabs, lists, menus). Notes' text is not */
/* affected. */
export type Density = 'comfortable' | 'compact';

/* How the page moves when a heading is chosen in Contents: a smooth slide, or an instant jump. */
export type ContentsScroll = 'smooth' | 'instant';

/* The order of the All notes list. */
export type NotesSort = 'edited' | 'opened' | 'title';

/* How a new note starts: continuous or block view, and pageless or on pages of a paper size. */
/* Notes already made keep their own. */
export type NewNotes = { mode: NoteMode; layout: PageLayout; pageSize: PageSize };

/* The accent colour, in the order Settings shows them (see app/accents.css). */
export const ACCENTS = ['blue', 'indigo', 'violet', 'rose', 'amber', 'teal', 'slate', 'sage'] as const;
export type Accent = (typeof ACCENTS)[number];

/* Where Starjot opens when the address names no page: Starjot Home, or a space's home. */
export type StartScreen = 'start' | ScreenId;

/* Which spaces are turned on. A space turned off is hidden everywhere, but its data is kept. At */
/* least one is always on. */
export type Spaces = Record<ScreenId, boolean>;

/* What Notespace's sidebar lists: starred notes, recently opened notes, and categories (all of */
/* them except the ones hidden, so a new category shows up by itself). folded: the lists folded */
/* away under their headings. */
export type SidebarLists = { starred: boolean; recent: boolean; categories: boolean; hiddenCategories: string[]; folded: string[] };

/* Where a note opens when clicked, searched or created: in the tab already open, in a new tab */
/* only for new notes, or always in a new tab. Ctrl + click does the opposite. */
export type OpenNotesIn = 'current' | 'new-notes' | 'always';

/* What drawing mode draws with: the chosen tool, and the pen's and highlighter's own colour and */
/* size. The eraser removes whole strokes; Select draws a box around strokes to anchor them into the */
/* text. selectEdge decides what happens to strokes on the box's edge: "whole" takes the strokes */
/* that are mostly inside it, "cut" cuts strokes at the edge. With snap on, an anchored drawing lines */
/* up with its line and the side of the text; with it off, it stays exactly where it is put. */
export type DrawingToolName = 'pen' | 'highlighter' | 'eraser' | 'select';
export type PenSettings = { color: string; size: number };
export type DrawingPreferences = {

  /* Drawing can be turned off in Settings: the pencil and its tools are hidden, but drawings */
  /* already in notes still show. */
  enabled: boolean;
  tool: DrawingToolName;
  pen: PenSettings;
  highlighter: PenSettings;
  selectEdge: 'whole' | 'cut';
  snap: boolean;

  /* How strokes are anchored: wrapped by the text (it moves aside) or in front of it. */
  anchorWrap: 'wrap' | 'front';
};

/* The rows of a note's details that can each be hidden (see NoteHeader), in the order shown. */
export const DETAIL_ROWS = ['category', 'description', 'created', 'comments', 'work', 'linkedFrom', 'remarks', 'subNotes'] as const;
export type DetailRow = (typeof DETAIL_ROWS)[number];

export type Preferences = {
  theme: Theme;
  accent: Accent;
  density: Density;
  startScreen: StartScreen;

  /* Whether Starjot opens with last time's tabs, splits and stacks, or fresh on the Start screen. */
  onStartup: 'continue' | 'fresh';
  spaces: Spaces;
  sidebar: SidebarLists;
  newNotes: NewNotes;
  openNotesIn: OpenNotesIn;

  /* Show a note opened in a new tab (Ctrl + click, Open in new tab, Open notes in) straight */
  /* away; when off (the default), it opens in the background. New notes are always shown. */
  focusNewTabs: boolean;

  /* Open a sub-note as soon as it is made; when off, it stays in the parent with its name */
  /* ready to type. */
  openNewSubNotes: boolean;

  /* Note zoom as a multiplier: 1 is 100%. */
  zoom: number;

  /* True while the sidebar is not docked (it then opens as a popup). The name is from when an */
  /* undocked sidebar was called collapsed; it is kept so the saved choice still loads. */
  sidebarCollapsed: boolean;
  contentsScroll: ContentsScroll;
  notesSort: NotesSort;

  /* Notespace Home's All notes as rows, or as larger cards in a grid. */
  notesView: 'list' | 'gallery';

  /* The widths of the Timeline's Work, Status and Assignee columns, as last dragged. */
  timelineColumns: TimelineColumns;

  /* Note colours on rows and cards; when off, a note's colour shows only in its hover preview. */
  noteColorsInLists: boolean;

  /* Fade the page bar above a note while typing, until the mouse moves. */
  hideHeaderWhileTyping: boolean;

  /* Rows of a note's details hidden in every note (Customize details shows them again). Hiding a */
  /* row never changes what the note holds. */
  hiddenDetails: DetailRow[];

  /* Helpful tips: shortcuts in tooltips and the search box, and hints in empty lists. */
  tips: boolean;

  /* Reduce interface motion independently of the operating system setting. */
  reduceAnimations: boolean;

  /* The browser's spelling check in notes, and Markdown shortcuts and "--" while typing. */
  spellcheck: boolean;
  typingShortcuts: boolean;

  /* Keyboard shortcuts given other keys in Settings, by shortcut (see shortcuts.ts); the rest */
  /* keep their defaults. */
  shortcuts: Record<string, string>;
  drawing: DrawingPreferences;

  /* The choices last made in the Export window. */
  exportSettings: ExportSettings;

  /* Text and background colours used most recently, newest first (up to five). */
  recentColors: ColorClass[];
};

/* Whether a note opens in a new tab, from Settings → Notes → Open notes in. reversed is true for */
/* Ctrl + click, which does the opposite; created is true for a note just made. */
export function opensInNewTab(reversed: boolean, created = false) {
  const { openNotesIn } = getPreferences();
  const newTab = openNotesIn === 'always' || (openNotesIn === 'new-notes' && created);
  return newTab !== reversed;
}

export const RECENT_COLORS = 5;

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2;
export const ZOOM_STEP = 0.1;

const listeners = new Set<() => void>();


/* =========================
   Loading and Saving
   ========================= */

/* A saved pen's colour and size, or the defaults when they are missing or broken. */
function loadPen(saved: unknown, defaults: PenSettings): PenSettings {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const color = String(record.color ?? '');
  return {
    color: color === INK || HEX_COLOR.test(color) ? color : defaults.color,
    size: typeof record.size === 'number' ? clampSize(record.size) : defaults.size
  };
}

/* Both spaces are on unless saved otherwise; if both were somehow off, both come back on. */
function loadSpaces(saved: unknown): Spaces {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const spaces = { notes: record.notes !== false, boardspace: record.boardspace !== false };
  return spaces.notes || spaces.boardspace ? spaces : { notes: true, boardspace: true };
}

function loadSidebar(saved: unknown): SidebarLists {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  return {
    starred: record.starred !== false,
    recent: record.recent !== false,
    categories: record.categories === true,
    hiddenCategories: Array.isArray(record.hiddenCategories) ? record.hiddenCategories.filter((id): id is string => typeof id === 'string').slice(0, 200) : [],
    folded: Array.isArray(record.folded) ? record.folded.filter((id): id is string => typeof id === 'string').slice(0, 20) : []
  };
}

/* Saved shortcut keys, kept only when they look like keys ("Ctrl+K"); shortcuts.ts checks */
/* which shortcuts exist. */
function loadShortcuts(saved: unknown): Record<string, string> {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(record).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && /^(Ctrl|Alt)\+[^\s]{1,30}$/.test(entry[1])).slice(0, 40));
}

function loadNewNotes(saved: unknown): NewNotes {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  return {
    mode: record.mode === 'blocks' ? 'blocks' : 'continuous',
    layout: record.layout === 'paginated' ? 'paginated' : 'pageless',
    pageSize: record.pageSize === 'letter' ? 'letter' : 'a4'
  };
}

function loadDrawing(saved: unknown): DrawingPreferences {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const tool = record.tool === 'highlighter' || record.tool === 'eraser' || record.tool === 'select' ? record.tool : 'pen';
  return {
    enabled: record.enabled !== false,
    tool,
    pen: loadPen(record.pen, { color: INK, size: 3 }),
    highlighter: loadPen(record.highlighter, { color: '#ffd84d', size: 18 }),
    selectEdge: record.selectEdge === 'cut' ? 'cut' : 'whole',
    snap: record.snap !== false,
    anchorWrap: record.anchorWrap === 'front' ? 'front' : 'wrap'
  };
}

/* The Timeline's columns, in pixels: how narrow and wide each may be dragged, and where it starts. */
export type TimelineColumn = 'work' | 'status' | 'assignee';
export type TimelineColumns = Record<TimelineColumn, number>;
export const TIMELINE_COLUMNS: Record<TimelineColumn, { min: number; max: number; initial: number }> = {
  work: { min: 160, max: 640, initial: 296 },
  status: { min: 96, max: 280, initial: 136 },
  assignee: { min: 120, max: 320, initial: 168 }
};

export function clampColumn(column: TimelineColumn, width: number) {
  const { min, max } = TIMELINE_COLUMNS[column];
  return Math.round(Math.min(max, Math.max(min, width)));
}

function loadTimelineColumns(saved: unknown): TimelineColumns {
  const record = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const width = (column: TimelineColumn) => (typeof record[column] === 'number' ? clampColumn(column, record[column] as number) : TIMELINE_COLUMNS[column].initial);
  return { work: width('work'), status: width('status'), assignee: width('assignee') };
}

/* Light mode is the default; once a theme is chosen in Settings it is remembered between visits. */
function load(): Preferences {
  const defaults: Preferences = {
    theme: 'system', accent: 'blue', density: 'comfortable', startScreen: 'start', onStartup: 'continue', spaces: loadSpaces(null), sidebar: loadSidebar(null), newNotes: loadNewNotes(null), openNotesIn: 'current', focusNewTabs: false, openNewSubNotes: true, zoom: 1, sidebarCollapsed: false, contentsScroll: 'smooth', notesSort: 'edited', notesView: 'list', timelineColumns: loadTimelineColumns(null), noteColorsInLists: true, hideHeaderWhileTyping: true, hiddenDetails: [], tips: true, reduceAnimations: false, spellcheck: true, typingShortcuts: true, shortcuts: {}, drawing: loadDrawing(null),
    exportSettings: normalizeExportSettings(null),
    recentColors: []
  };
  const saved = readPreferences();
  return {
    theme: saved.theme === 'dark' || saved.theme === 'light' || saved.theme === 'system' ? saved.theme : defaults.theme,
    accent: ACCENTS.find(accent => accent === saved.accent) ?? defaults.accent,
    density: saved.density === 'compact' ? 'compact' : defaults.density,
    startScreen: saved.startScreen === 'notes' || saved.startScreen === 'boardspace' ? saved.startScreen : defaults.startScreen,
    onStartup: saved.onStartup === 'fresh' ? 'fresh' : 'continue',
    spaces: loadSpaces(saved.spaces),
    sidebar: loadSidebar(saved.sidebar),
    newNotes: loadNewNotes(saved.newNotes),
    openNotesIn: saved.openNotesIn === 'new-notes' || saved.openNotesIn === 'always' ? saved.openNotesIn : defaults.openNotesIn,
    focusNewTabs: saved.focusNewTabs === true,
    openNewSubNotes: saved.openNewSubNotes !== false,
    zoom: typeof saved.zoom === 'number' ? clampZoom(saved.zoom) : defaults.zoom,
    sidebarCollapsed: saved.sidebarCollapsed === true,
    contentsScroll: saved.contentsScroll === 'instant' ? 'instant' : 'smooth',
    notesSort: saved.notesSort === 'opened' || saved.notesSort === 'title' ? saved.notesSort : defaults.notesSort,
    notesView: saved.notesView === 'gallery' ? 'gallery' : 'list',
    timelineColumns: loadTimelineColumns(saved.timelineColumns),
    noteColorsInLists: saved.noteColorsInLists !== false,
    hideHeaderWhileTyping: saved.hideHeaderWhileTyping !== false,
    hiddenDetails: Array.isArray(saved.hiddenDetails) ? DETAIL_ROWS.filter(row => (saved.hiddenDetails as unknown[]).includes(row)) : [],
    tips: saved.tips !== false,
    reduceAnimations: saved.reduceAnimations === true,
    spellcheck: saved.spellcheck !== false,
    typingShortcuts: saved.typingShortcuts !== false,
    shortcuts: loadShortcuts(saved.shortcuts),
    drawing: loadDrawing(saved.drawing),
    exportSettings: normalizeExportSettings(saved.exportSettings),
    recentColors: Array.isArray(saved.recentColors) ? saved.recentColors.filter((name): name is ColorClass => isColorClass(String(name))).slice(0, RECENT_COLORS) : []
  };
}

let preferences = load();

function clampZoom(zoom: number) {
  return Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom)) * 10) / 10;
}

export function updatePreferences(changes: Partial<Preferences>) {
  preferences = { ...preferences, ...changes };
  if (changes.zoom !== undefined) preferences.zoom = clampZoom(changes.zoom);
  writePreferences(preferences);
  applyTheme();
  listeners.forEach(listener => listener());
}

/* The light or dark theme shown: the chosen one, or the computer's for System. */
const systemDark = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function shownTheme(): 'light' | 'dark' {
  if (preferences.theme !== 'system') return preferences.theme;
  return systemDark?.matches ? 'dark' : 'light';
}

/* With System chosen, the app follows the computer's mode as it changes. */
systemDark?.addEventListener?.('change', () => {
  if (preferences.theme !== 'system') return;
  applyTheme();
  listeners.forEach(listener => listener());
});

/* The theme, accent, density and helpful tips are data-theme, data-accent, data-density and */
/* data-tips attributes on <html>, which the dark stylesheet, app/accents.css, app/density.css */
/* and the hint styles look for. */
export function applyTheme() {
  document.documentElement.dataset.theme = shownTheme();
  document.documentElement.dataset.accent = preferences.accent;
  document.documentElement.dataset.tips = preferences.tips ? 'on' : 'off';
  document.documentElement.dataset.reduceAnimations = preferences.reduceAnimations ? 'on' : 'off';
  document.documentElement.dataset.density = preferences.density;

  /* The browser's own bar takes the page colour (--bg, and --dark-page in app/dark-palette.css). */
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', shownTheme() === 'dark' ? '#18191b' : '#f7f9fc');
}

export function getPreferences() {
  return preferences;
}

export function changeZoom(direction: -1 | 0 | 1) {
  updatePreferences({ zoom: direction === 0 ? 1 : preferences.zoom + direction * ZOOM_STEP });
}


/* =========================
   React Hook
   ========================= */

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function usePreferences() {
  return useSyncExternalStore(subscribe, () => preferences);
}
