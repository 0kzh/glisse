import {
  Button,
  Checkbox,
  Menu,
  Modal,
  RadioGroup,
  Select,
  Stepper,
} from "glisse";
import { type CSSProperties, useState } from "react";

const row: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  minHeight: 36,
};

export default function Example() {
  const [open, setOpen] = useState(false);
  const [copies, setCopies] = useState(1);
  const [pages, setPages] = useState("all");
  return (
    <>
      <Button onClick={() => setOpen(true)}>Print…</Button>
      <Modal size="sm" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Title>Print</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ fontSize: 13 }}>
          <label style={row}>
            Printer
            <Select
              aria-label="Printer"
              defaultValue="studio"
              items={[
                { value: "studio", label: "Studio LaserJet" },
                { value: "office", label: "Office Colour" },
              ]}
            />
          </label>
          <div style={row}>
            Copies
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {copies}
              <Stepper
                aria-label="Copies"
                value={copies}
                onValueChange={setCopies}
                min={1}
                max={99}
              />
            </span>
          </div>
          <div style={{ ...row, alignItems: "flex-start", paddingBlock: 8 }}>
            Pages
            <RadioGroup
              aria-label="Pages"
              value={pages}
              onValueChange={setPages}
              items={[
                { value: "all", label: "All 12 pages" },
                { value: "current", label: "This page" },
              ]}
            />
          </div>
          <label style={{ ...row, justifyContent: "flex-start" }}>
            <Checkbox defaultChecked /> Print in colour
          </label>
        </Modal.Body>
        <Modal.Footer>
          <Menu
            aria-label="PDF"
            align="start"
            style={{ marginInlineEnd: "auto" }}
            items={[
              { label: "Open in Preview" },
              { label: "Save as PDF…" },
              "separator",
              { label: "Send in Mail" },
            ]}
          />
          <Modal.Close>Cancel</Modal.Close>
          <Modal.Close variant="filled">Print</Modal.Close>
        </Modal.Footer>
      </Modal>
    </>
  );
}
