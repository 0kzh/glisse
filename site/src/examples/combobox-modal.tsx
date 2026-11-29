import { Button, Combobox, Input, Modal } from "glisse";
import { useState } from "react";

const zones = [
  { value: "utc-8", label: "Pacific Time (UTC−8)" },
  { value: "utc-5", label: "Eastern Time (UTC−5)" },
  { value: "utc", label: "Greenwich Mean Time (UTC)" },
  { value: "utc+1", label: "Central European Time (UTC+1)" },
  { value: "utc+5.5", label: "India Standard Time (UTC+5:30)" },
  { value: "utc+8", label: "China Standard Time (UTC+8)" },
  { value: "utc+9", label: "Japan Standard Time (UTC+9)" },
  { value: "utc+10", label: "Australian Eastern Time (UTC+10)" },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>New event…</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="New event"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="filled" onClick={() => setOpen(false)}>
              Add
            </Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: 12 }}>
          <Input aria-label="Title" placeholder="Title" style={{ maxWidth: "none" }} />
          <Combobox aria-label="Time zone" placeholder="Time zone" items={zones} defaultValue="utc" style={{ maxWidth: "none" }} />
        </div>
      </Modal>
    </>
  );
}
