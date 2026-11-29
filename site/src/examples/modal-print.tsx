import { Button, Checkbox, Input, Menu, Modal, RadioGroup, Select, Stepper } from "glisse";
import { type CSSProperties, useState } from "react";

const line: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 40 };
const rule: CSSProperties = { height: 1, background: "color-mix(in srgb, currentColor 10%, transparent)", margin: "6px 0" };

/** The Print dialog: a preview that stays put beside options that scroll, sections that fold, and a menu at the footer's other end. */
export default function Example() {
  const [open, setOpen] = useState(false);
  const [copies, setCopies] = useState(1);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState("all");
  const [layout, setLayout] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Print…</Button>
      <Modal
        size="sm"
        open={open}
        onOpenChange={setOpen}
        title="Print"
        closeButton={false}
        style={{ "--lg-modal-width": "700px" } as CSSProperties}
        footer={
          <>
            <div style={{ marginInlineEnd: "auto", display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <Menu aria-label="PDF" align="start" items={[{ label: "Open in Preview" }, { label: "Save as PDF…" }, "separator", { label: "Send in Mail" }]} />
              PDF
            </div>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="filled" onClick={() => setOpen(false)}>Print</Button>
          </>
        }
      >
        <div style={{ display: "flex", gap: 24, fontSize: 13 }}>
          <div style={{ flex: "none", width: 250, position: "sticky", top: 0, alignSelf: "flex-start", display: "grid", justifyItems: "center", gap: 10 }}>
            <div style={{ width: 200, aspectRatio: "210 / 297", borderRadius: 4, background: "#fff", color: "#111", padding: 18, boxShadow: "0 4px 16px rgb(0 0 0 / 0.25)", fontSize: 7, lineHeight: 1.5 }}>
              <strong style={{ fontSize: 11 }}>Quarterly report</strong>
              <p>Page {page} of 12. Glass that bends what's behind it, a lens that lifts as it's held, and springs that take up where a drag lets go.</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Stepper aria-label="Page" value={page} onValueChange={setPage} min={1} max={12} />
              {page} of 12
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <label style={line}>
              Printer <Select aria-label="Printer" defaultValue="studio" items={[{ value: "studio", label: "Studio LaserJet" }, { value: "office", label: "Office Colour" }]} />
            </label>
            <label style={line}>
              Presets <Select aria-label="Presets" defaultValue="default" items={[{ value: "default", label: "Default Settings" }, { value: "draft", label: "Draft" }]} />
            </label>
            <div style={rule} />
            <div style={line}>
              Copies
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {copies} <Stepper aria-label="Copies" value={copies} onValueChange={setCopies} min={1} max={99} />
              </span>
            </div>
            <div style={{ ...line, alignItems: "flex-start", paddingTop: 10 }}>
              Pages
              <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
                <RadioGroup aria-label="Pages" value={pages} onValueChange={setPages} items={[{ value: "all", label: "All 12 pages" }, { value: "range", label: "Range" }]} />
                <span style={{ display: "flex", alignItems: "center", gap: 8, opacity: pages === "range" ? 1 : 0.4 }}>
                  from <Input aria-label="From" defaultValue="1" disabled={pages !== "range"} style={{ width: 64 }} /> to{" "}
                  <Input aria-label="To" defaultValue="12" disabled={pages !== "range"} style={{ width: 64 }} />
                </span>
              </div>
            </div>
            <label style={{ ...line, justifyContent: "flex-start" }}>
              <Checkbox defaultChecked /> Print in colour
            </label>
            <label style={{ ...line, justifyContent: "flex-start" }}>
              <Checkbox /> Double-sided
            </label>
            <div style={rule} />
            <button type="button" aria-expanded={layout} onClick={() => setLayout(!layout)} style={{ all: "unset", ...line, width: "100%", fontWeight: 600, cursor: "default" }}>
              Layout <span aria-hidden="true" style={{ rotate: layout ? "90deg" : "0deg", transition: "rotate 0.2s" }}>›</span>
            </button>
            {layout && (
              <>
                <label style={line}>
                  Pages per sheet <Select aria-label="Pages per sheet" defaultValue="1" items={["1", "2", "4", "6", "9", "16"].map((value) => ({ value, label: value }))} />
                </label>
                <label style={line}>
                  Border <Select aria-label="Border" defaultValue="none" items={[{ value: "none", label: "None" }, { value: "hair", label: "Single hairline" }]} />
                </label>
                <label style={{ ...line, justifyContent: "flex-start" }}>
                  <Checkbox /> Flip horizontally
                </label>
              </>
            )}
            <div style={rule} />
            <div style={{ ...line, fontWeight: 600 }}>Paper Handling <span aria-hidden="true">›</span></div>
            <div style={rule} />
            <div style={{ ...line, fontWeight: 600 }}>Printer Info <span aria-hidden="true">›</span></div>
          </div>
        </div>
      </Modal>
    </>
  );
}
