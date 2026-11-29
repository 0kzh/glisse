import { SearchField, Toolbar, ToolbarTitle } from "glisse";
import { useState } from "react";

const icon = (d: string) => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function Example() {
  const [view, setView] = useState("grid");
  return (
    <Toolbar
      aria-label="Library"
      style={{ width: "min(100%, 560px)" }}
      items={[
        [
          { label: "Back", icon: icon("M11 4 6 9l5 5") },
          { label: "Forward", icon: icon("m7 4 5 5-5 5"), disabled: true },
        ],
        <ToolbarTitle title="Library" subtitle="24 albums" />,
        "spacer",
        [
          { label: "Grid", icon: icon("M3.5 3.5h4v4h-4zM10.5 3.5h4v4h-4zM3.5 10.5h4v4h-4zM10.5 10.5h4v4h-4z"), pressed: view === "grid", onSelect: () => setView("grid") },
          { label: "List", icon: icon("M6.5 5h8M6.5 9h8M6.5 13h8M3.5 5h.01M3.5 9h.01M3.5 13h.01"), pressed: view === "list", onSelect: () => setView("list") },
        ],
        [
          { label: "Share", icon: icon("M9 11V2.5M6 5l3-3 3 3M4.5 8.5v6h9v-6") },
          { label: "Add", icon: icon("M9 3.5v11M3.5 9h11") },
        ],
        <SearchField aria-label="Search" placeholder="Search" style={{ width: 150 }} />,
      ]}
    />
  );
}
