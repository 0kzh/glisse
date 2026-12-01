import { Button, Input, Modal, Switch } from "glisse";
import { useState } from "react";

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>New project…</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="New project"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="filled" onClick={() => setOpen(false)}>
              Create
            </Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: 12 }}>
          <Input aria-label="Name" placeholder="Name" style={{ maxWidth: "none" }} />
          <Input aria-label="Description" placeholder="Description" style={{ maxWidth: "none" }} />
          <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            Share with my team
            <Switch defaultChecked />
          </label>
        </div>
      </Modal>
    </>
  );
}
