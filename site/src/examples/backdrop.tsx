import { Glass } from "glisse";

export default function Example({ photo }: { photo?: string }) {
  return (
    <div style={{ position: "relative" }}>
      {/* Anything marked data-glisse-backdrop is what glass above it bends. */}
      <img data-glisse-backdrop="" src={photo} alt="" />
      <Glass style={{ position: "absolute", inset: "auto 16px 16px", borderRadius: 24 }}>Caption</Glass>
    </div>
  );
}
