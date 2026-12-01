import { TabBar } from "glisse";
import { useState } from "react";

const glyph = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const items = [
  { value: "home", label: "Home", icon: glyph("M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z") },
  { value: "search", label: "Search", icon: glyph("M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4") },
  { value: "library", label: "Library", icon: glyph("m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5") },
];

export default function Example() {
  const [tab, setTab] = useState("home");
  return <TabBar aria-label="Sections" items={items} value={tab} onValueChange={setTab} />;
}
