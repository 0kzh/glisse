import type { ReactNode } from "react";

const BOX = "M4 3.5h10A1.5 1.5 0 0 1 15.500 5v8a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 13V5A1.500 1.500 0 0 1 4 3.500z";
const RING = "M9 2.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13z";
const dot = (cx: number, cy: number, r = 0.95) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;

// Drawn here in the manner of SF Symbols, whose own glyphs Apple licenses only for its platforms.
const SYMBOLS = {
  book: <path d="M9 5.250C7.500 4.200 5.500 3.900 3 4.200v9.300c2.500-.3 4.500 0 6 1.050 1.500-1.050 3.500-1.350 6-1.050V4.200c-2.500-.3-4.500 0-6 1.050zM9 5.250v9.300" />,
  download: (
    <>
      <path d={RING} />
      <path d="M9 5.750v6M6.500 9.250 9 11.750l2.500-2.500" />
    </>
  ),
  photo: (
    <>
      <path d={BOX} />
      <path d="m2.750 12 3.250-3.250 3 3 2-2 4.250 3.500" />
      {dot(11.5, 6.6, 0.9)}
    </>
  ),
  // A box, shut: the package.
  package: (
    <>
      <path d="M9 2.500 15 5.750v6.500L9 15.500 3 12.250v-6.500z" />
      <path d="M3 5.750 9 9l6-3.250M9 9v6.500" />
    </>
  ),
  // A slash in a key: what a skill is called with.
  slash: (
    <>
      <path d="M5.500 3h7A2.500 2.500 0 0 1 15 5.500v7a2.500 2.500 0 0 1-2.500 2.500h-7A2.500 2.500 0 0 1 3 12.500v-7A2.500 2.500 0 0 1 5.500 3z" />
      <path d="M10.500 6 7.500 12" />
    </>
  ),
  halves: (
    <>
      <path d={RING} />
      <path d="M9 2.500a6.500 6.500 0 0 0 0 13z" fill="currentColor" />
    </>
  ),
  drop: <path d="M9 2.500c2.600 3.100 4.500 5.500 4.500 8a4.500 4.500 0 0 1-9 0c0-2.500 1.900-4.900 4.500-8z" />,
  capsule: (
    <>
      <path d="M6 5.500h6a3.500 3.500 0 0 1 0 7H6a3.500 3.500 0 0 1 0-7z" />
      <path d="M6.750 9h4.500" />
    </>
  ),
  toggle: (
    <>
      <path d="M6.500 5h5a4 4 0 0 1 0 8h-5a4 4 0 0 1 0-8z" />
      {dot(11.5, 9, 2)}
    </>
  ),
  sliders: (
    <>
      <path d="M2.500 5h5.250M12.250 5h3.250M2.500 9h1.250M8.250 9h7.250M2.500 13h7M14 13h1.500" />
      <circle cx="10" cy="5" r="1.750" />
      <circle cx="6" cy="9" r="1.750" />
      <circle cx="11.750" cy="13" r="1.750" />
    </>
  ),
  thirds: (
    <>
      <path d="M4 4.500h10A1.500 1.500 0 0 1 15.500 6v6a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 12V6A1.500 1.500 0 0 1 4 4.500zM6.850 4.500v9M11.150 4.500v9" />
    </>
  ),
  dock: (
    <>
      <path d={BOX} />
      <path d="M5.750 11.500h6.500" />
    </>
  ),
  ellipsis: (
    <>
      <path d={RING} />
      {dot(6, 9)}
      {dot(9, 9)}
      {dot(12, 9)}
    </>
  ),
  pointer: <path d="M5.25 3v11l2.9-2.7 1.95 4.2 1.7-.8-1.95-4.15 3.9-.3Z" />,
  bottom: (
    <>
      <path d={BOX} />
      <path d="M5.250 9.750h7.500v2.250h-7.500z" fill="currentColor" strokeWidth="1" />
    </>
  ),
  alert: (
    <>
      <path d="M9 3.250 15.500 14.250h-13z" />
      <path d="M9 7.500v3" />
      {dot(9, 12.25, 0.8)}
    </>
  ),
  centre: (
    <>
      <path d={BOX} />
      <path d="M6.250 7.250h5.500v3.500h-5.500z" fill="currentColor" strokeWidth="1" />
    </>
  ),
  sidebar: (
    <>
      <path d={BOX} />
      <path d="M6.750 3.500v11M4.250 6.250h.5M4.250 8.250h.5M4.250 10.250h.5" />
    </>
  ),
  top: (
    <>
      <path d={BOX} />
      <path d="M5.250 6h7.500v2.250h-7.500z" fill="currentColor" strokeWidth="1" />
    </>
  ),
  scroll: <path d="M9 2.750v12.500M6 5.750l3-3 3 3M6 12.250l3 3 3-3" />,
  field: (
    <>
      <path d="M4 5h10a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 14 13H4a1.500 1.500 0 0 1-1.500-1.500v-5A1.500 1.500 0 0 1 4 5z" />
      <path d="M5.750 7.250v3.500" />
    </>
  ),
  search: <path d="M8 12.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM11.250 11.250l3.250 3.250" />,
  check: (
    <>
      <path d="M5 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="m6 9.250 2.250 2.250 3.750-4.750" />
    </>
  ),
  list: (
    <>
      <path d="M6.500 5h8.500M6.500 9h8.500M6.500 13h8.500" />
      {dot(3.4, 5)}
      {dot(3.4, 9)}
      {dot(3.4, 13)}
    </>
  ),
  radio: (
    <>
      <path d={RING} />
      {dot(9, 9, 3)}
    </>
  ),
  plusminus: <path d="M3 6.250h5M5.500 3.750v5M10 12.500h5M11.750 3.500 6.250 14.500" />,
  chevrons: <path d="m5.750 7 3.250-3.250L12.250 7M5.750 11 9 14.250 12.250 11" />,
  progress: (
    <>
      <path d={RING} opacity="0.3" />
      <path d="M9 2.500A6.500 6.500 0 1 1 2.500 9" />
    </>
  ),
  spinner: (
    <>
      <path d="M9 2.250v3M13.773 4.227l-2.121 2.121M15.750 9h-3" />
      <path d="M13.773 13.773l-2.121-2.121M9 15.750v-3M4.227 13.773l2.121-2.121" opacity="0.55" />
      <path d="M2.250 9h3M4.227 4.227l2.121 2.121" opacity="0.3" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type SymbolName = keyof typeof SYMBOLS;

export function Symbol({ name }: { name: SymbolName }) {
  return (
    <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {SYMBOLS[name]}
    </svg>
  );
}

/** The symbol beside each page in the navigation. */
export const SYMBOL_OF: Record<string, SymbolName> = {
  "/": "book",
  "/docs/installation": "download",
  "/docs/theming": "halves",
  "/docs/skill": "slash",
  "/docs/components/glass": "drop",
  "/docs/components/button": "capsule",
  "/docs/components/switch": "toggle",
  "/docs/components/slider": "sliders",
  "/docs/components/segmented-control": "thirds",
  "/docs/components/tab-bar": "dock",
  "/docs/components/menu": "ellipsis",
  "/docs/components/context-menu": "pointer",
  "/docs/components/sheet": "bottom",
  "/docs/components/dialog": "alert",
  "/docs/components/modal": "centre",
  "/docs/components/sidebar": "sidebar",
  "/docs/components/toolbar": "top",
  "/docs/components/scroll-area": "scroll",
  "/docs/components/input": "field",
  "/docs/components/search-field": "search",
  "/docs/components/checkbox": "check",
  "/docs/components/combobox": "list",
  "/docs/components/radio-group": "radio",
  "/docs/components/stepper": "plusminus",
  "/docs/components/select": "chevrons",
  "/docs/components/progress": "progress",
  "/docs/components/spinner": "spinner",
};
