import { Stepper } from "glisse";
import { useState } from "react";

export default function Example() {
  const [copies, setCopies] = useState(3);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span>Copies: {copies}</span>
      <Stepper aria-label="Copies" value={copies} onValueChange={setCopies} min={1} max={10} />
    </div>
  );
}
