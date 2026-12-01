import { Button } from "glisse";

const plus = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
    <path d="M8 3v10M3 8h10" />
  </svg>
);

export default function Example() {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <Button icon={plus} aria-label="Add" />
      <Button icon={plus}>New note</Button>
    </div>
  );
}
