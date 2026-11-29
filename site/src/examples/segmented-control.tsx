import { SegmentedControl } from "glisse";
import { useState } from "react";

const items = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function Example() {
  const [range, setRange] = useState("week");
  return <SegmentedControl aria-label="Range" items={items} value={range} onValueChange={setRange} />;
}
