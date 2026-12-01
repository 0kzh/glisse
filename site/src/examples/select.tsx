import { Select } from "glisse";

export default function Example() {
  return (
    <Select
      aria-label="Appearance"
      defaultValue="auto"
      items={[
        { value: "auto", label: "Automatic" },
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
      ]}
    />
  );
}
