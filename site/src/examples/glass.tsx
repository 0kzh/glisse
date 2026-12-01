import { Glass } from "glisse";
import type { CSSProperties } from "react";

const card: CSSProperties = { borderRadius: 24, padding: "16px 18px", width: 132, textAlign: "start" };
const note: CSSProperties = { marginTop: 2, fontSize: 12, opacity: 0.7 };

export default function Example() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
      <Glass variant="regular" interactive style={card}>
        <strong>Regular</strong>
        <div style={note}>Frosted</div>
      </Glass>
      <Glass variant="clear" interactive style={card}>
        <strong>Clear</strong>
        <div style={note}>See-through</div>
      </Glass>
      <Glass interactive style={card}>
        <strong>Default</strong>
        <div style={note}>For controls</div>
      </Glass>
    </div>
  );
}
