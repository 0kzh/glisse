import { Glass } from "glisse";

export default function Example({ photo = "/photo.jpg" }: { photo?: string }) {
  return (
    <div style={{ position: "relative", width: "min(420px, 100%)", aspectRatio: "16 / 10", borderRadius: 20, overflow: "hidden" }}>
      {/* The picture behind the glass. */}
      <img data-glisse-backdrop="" src={photo} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
      <Glass style={{ position: "absolute", inset: "auto 16px 16px", padding: "12px 16px", borderRadius: 22 }}>
        <strong>Over a picture</strong>
        <div style={{ marginTop: 2, fontSize: 12, opacity: 0.7 }}>Bends in every browser</div>
      </Glass>
    </div>
  );
}
