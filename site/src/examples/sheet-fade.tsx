import { Button, Sheet } from "glisse";
import { useState } from "react";

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open sheet</Button>
      <Sheet aria-label="Places" open={open} onOpenChange={setOpen} snapPoints={["148px", "355px", 0.95]} fadeFromIndex={0}>
        <h3 style={{ margin: "4px 0 12px", fontSize: 17 }}>Places</h3>
        {Array.from({ length: 30 }, (_, index) => (
          <p key={index} style={{ margin: 0, padding: "10px 0", borderTop: "0.5px solid var(--lg-separator)" }}>
            Place {index + 1}
          </p>
        ))}
      </Sheet>
    </>
  );
}
