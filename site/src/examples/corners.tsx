import { Button, Glass, SegmentedControl } from "glisse";
import type { CSSProperties } from "react";

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** `shape` is the corners' shape, as CSS's corner-shape names it. */
export default function Example({ shape = "squircle" }: { shape?: string }) {
  return (
    <div style={{ "--lg-corner-shape": shape, display: "grid", justifyItems: "center", gap: 20 } as CSSProperties}>
      <Glass variant="clear" aria-hidden style={{ width: 240, height: 120, borderRadius: 44 }} />
      <Button>Continue</Button>
      <SegmentedControl aria-label="Range" items={ranges} defaultValue="week" />
    </div>
  );
}
