import { Menu } from "glisse";

const glyph = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const pencil = glyph("M4 20l1-4.500L16.500 4a2.120 2.120 0 0 1 3 3L8 18.500zM14.500 6l3 3");
const copy = glyph("M9 9h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM4 15V6a2 2 0 0 1 2-2h9");
const share = glyph("M12 15V3.500M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1h-1");
const trash = glyph("M4 6.500h16M9.500 6.500V4.500h5v2M6 6.500l1 13a1.500 1.500 0 0 0 1.500 1.500h7a1.500 1.500 0 0 0 1.500-1.500l1-13M10 10.500v6M14 10.500v6");

export default function Example() {
  return (
    <Menu
      aria-label="More"
      items={[
        { label: "Rename", icon: pencil, onSelect: () => console.log("rename") },
        { label: "Duplicate", icon: copy },
        { label: "Share…", icon: share },
        { label: "Select All" },
        "separator",
        { label: "Delete", icon: trash, destructive: true },
      ]}
    />
  );
}
