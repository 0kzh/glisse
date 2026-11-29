import { Glass } from "glisse";
import type { CSSProperties } from "react";

const card: CSSProperties = { borderRadius: 24, padding: "16px 18px", width: 150, textAlign: "start" };
const note: CSSProperties = { marginTop: 2, fontSize: 12, opacity: 0.7 };

export default function Example() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
      <Glass variant="regular" style={card}>
        <strong>Regular</strong>
        <div style={note}>Frosts what's behind</div>
      </Glass>
      <Glass variant="clear" style={card}>
        <strong>Clear</strong>
        <div style={note}>Lets it through</div>
      </Glass>
      <Glass variant="regular" interactive style={card}>
        <strong>Interactive regular</strong>
        <div style={note}>Press and drag</div>
      </Glass>
      <Glass variant="clear" interactive style={card}>
        <strong>Interactive clear</strong>
        <div style={note}>Press and drag</div>
      </Glass>
    </div>
  );
}
