import { Button, Sheet, Switch } from "glisse";
import { useState } from "react";

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open sheet</Button>
      <Sheet aria-label="Share" open={open} onOpenChange={setOpen} fullWidth>
        <h3 style={{ margin: "4px 0 6px", fontSize: 17 }}>Share album</h3>
        <p style={{ margin: "0 0 16px", opacity: 0.7 }}>Anyone with the link can see these photos.</p>
        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          Allow comments <Switch defaultChecked />
        </label>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="filled" onClick={() => setOpen(false)}>
            Copy link
          </Button>
        </div>
      </Sheet>
    </>
  );
}
