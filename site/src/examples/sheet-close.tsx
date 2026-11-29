import { Button, Sheet, Switch } from "glisse";
import { useState } from "react";

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open sheet</Button>
      <Sheet
        title="Share album"
        closeButton
        action={
          <Button variant="filled" onClick={() => setOpen(false)}>
            Done
          </Button>
        }
        open={open}
        onOpenChange={setOpen}
      >
        <p style={{ margin: "0 0 16px", opacity: 0.7 }}>Anyone with the link can see these photos.</p>
        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          Allow comments <Switch defaultChecked />
        </label>
      </Sheet>
    </>
  );
}
