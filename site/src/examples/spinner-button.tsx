import { Button } from "glisse";
import { useEffect, useState } from "react";

export default function Example() {
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!saving) return;
    const done = setTimeout(() => setSaving(false), 2000);
    return () => clearTimeout(done);
  }, [saving]);

  return (
    <Button variant="filled" loading={saving} onClick={() => setSaving(true)}>
      {saving ? "Saving…" : "Save"}
    </Button>
  );
}
