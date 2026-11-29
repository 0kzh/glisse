import { RadioGroup } from "glisse";

export default function Example() {
  return (
    <RadioGroup
      aria-label="Appearance"
      defaultValue="auto"
      items={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "auto", label: "Automatic" },
      ]}
    />
  );
}
