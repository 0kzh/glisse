import { Glass } from "glisse";
import type { CSSProperties } from "react";

const card: CSSProperties = { borderRadius: 24, padding: "16px 18px", width: 150, textAlign: "start", color: "#fff" };

export default function Example() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
      <Glass variant="regular" tint="#0088ff" interactive style={card}>
        <strong>Regular, blue</strong>
      </Glass>
      <Glass variant="clear" tint="#0088ff" interactive style={card}>
        <strong>Clear, blue</strong>
      </Glass>
      <Glass variant="clear" tint="#ff375f" interactive style={card}>
        <strong>Clear, pink</strong>
      </Glass>
    </div>
  );
}
