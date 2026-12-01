import { Spinner } from "glisse";

export default function Example() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
      <Spinner size="sm" />
      <Spinner />
      <Spinner size="lg" />
    </div>
  );
}
