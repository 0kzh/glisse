import { Glass } from "glisse";

export default function Example() {
  return (
    <Glass style={{ padding: "18px 22px", borderRadius: 28, maxWidth: 280 }}>
      <strong>Now playing</strong>
      <p style={{ margin: "4px 0 0", opacity: 0.7 }}>Glass bends and frosts whatever is behind it.</p>
    </Glass>
  );
}
