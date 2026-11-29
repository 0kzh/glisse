import { Checkbox } from "glisse";

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Checkbox defaultChecked /> Show hidden files
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Checkbox /> Keep folders on top
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Checkbox indeterminate /> Sync all albums
      </label>
    </div>
  );
}
