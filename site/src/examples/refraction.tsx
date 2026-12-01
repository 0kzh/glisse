import { Glass, SegmentedControl } from "glisse";
import { useState } from "react";

export default function Example() {
  const [refraction, setRefraction] = useState("on");
  return (
    <div data-glisse-refraction={refraction} style={{ display: "grid", justifyItems: "center", gap: 20 }}>
      <Glass variant="clear" aria-hidden style={{ width: 240, height: 120, borderRadius: 36 }} />
      <SegmentedControl
        aria-label="Refraction"
        items={[
          { value: "on", label: "On" },
          { value: "off", label: "Off" },
        ]}
        value={refraction}
        onValueChange={setRefraction}
      />
    </div>
  );
}
