import { ScrollArea, Toolbar, ToolbarTitle } from "glisse";

const notes = [
  "Glass that's held in the bar bends what scrolls under it.",
  "What passes behind the bar goes out of focus, and fades by more than half.",
  "It ends in a line at the bar's foot, which shows once anything has passed under.",
  "The scroller starts below the bar, so it's never softened with the rest.",
];

export default function Example() {
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", width: 420, height: 320, borderRadius: 14, overflow: "hidden", background: "var(--bg)", color: "var(--fg)", border: "1px solid var(--line)", boxShadow: "0 12px 40px rgb(0 0 0 / 0.12)", fontSize: 14 }}>
      <Toolbar
        aria-label="Notes"
        style={{ position: "absolute", inset: "0 0 auto", zIndex: 1, padding: "12px 12px 8px" }}
        items={[<ToolbarTitle title="Notes" subtitle="24 notes" />, "spacer", [{ label: "New Note", icon: <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M9 3.500v11M3.500 9h11" /></svg> }]]}
      />
      <ScrollArea bar={56}>
        <div style={{ padding: "4px 16px 16px" }}>
          {Array.from({ length: 24 }, (_, index) => (
            <p key={index} style={{ margin: 0, padding: "10px 0", borderBottom: "1px solid color-mix(in srgb, currentColor 10%, transparent)" }}>
              <strong style={{ display: "block", fontWeight: 600 }}>Note {index + 1}</strong>
              <span style={{ opacity: 0.6 }}>{notes[index % notes.length]}</span>
            </p>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
