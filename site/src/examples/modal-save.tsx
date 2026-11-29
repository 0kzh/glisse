import { Button, Input, Modal, SearchField, Select } from "glisse";
import { type CSSProperties, useState } from "react";

const places = ["Recents", "Applications", "Desktop", "Documents", "Downloads", "iCloud Drive"];
const files = ["Archive", "Invoices", "Notes.txt", "Photos", "Plan.pages", "Report.pdf", "Taxes 2025", "Untitled.key"];

const field: CSSProperties = { display: "grid", gridTemplateColumns: "72px 1fr", alignItems: "center", gap: 10, fontSize: 13 };

/** The Save panel: a short form that opens out into a file browser, with New Folder at the footer's other end. */
export default function Example() {
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [place, setPlace] = useState("Documents");
  return (
    <>
      <Button onClick={() => setOpen(true)}>Save…</Button>
      <Modal
        size="sm"
        open={open}
        onOpenChange={setOpen}
        aria-label="Save"
        closeButton={false}
        style={{ "--lg-modal-width": full ? "720px" : "440px" } as CSSProperties}
        footer={
          <>
            {full && <Button style={{ marginInlineEnd: "auto" }}>New Folder</Button>}
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="filled" type="submit" form="save-as">Save</Button>
          </>
        }
      >
        <form
          id="save-as"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
          style={{ display: "grid", gap: 10, maxWidth: 400, margin: "4px auto 0" }}
        >
          <label style={field}>
            <span style={{ textAlign: "end" }}>Save As:</span>
            <Input aria-label="Save As" defaultValue="Untitled" autoFocus />
          </label>
          <label style={field}>
            <span style={{ textAlign: "end" }}>Tags:</span>
            <Input aria-label="Tags" />
          </label>
          {!full && (
            <div style={field}>
              <span style={{ textAlign: "end" }}>Where:</span>
              <div style={{ display: "flex", gap: 8 }}>
                <Select aria-label="Where" value={place} onValueChange={setPlace} items={places.map((value) => ({ value, label: value }))} style={{ flex: 1 }} />
                <Button aria-label="Show the browser" aria-expanded={false} onClick={() => setFull(true)} icon={<Chevron />} />
              </div>
            </div>
          )}
        </form>
        {full && (
          <div style={{ display: "flex", gap: 16, height: 300, marginTop: 16, fontSize: 13 }}>
            <nav aria-label="Places" style={{ flex: "none", width: 150, overflow: "auto" }}>
              <div style={{ padding: "4px 8px", fontSize: 11, fontWeight: 600, opacity: 0.5 }}>Favourites</div>
              {places.map((name) => (
                <Row key={name} on={name === place} onClick={() => setPlace(name)}>
                  {name}
                </Row>
              ))}
            </nav>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <Button aria-label="Hide the browser" aria-expanded onClick={() => setFull(false)} icon={<Chevron up />} />
                <Select aria-label="Where" value={place} onValueChange={setPlace} items={places.map((value) => ({ value, label: value }))} style={{ flex: 1 }} />
                <SearchField aria-label="Search" placeholder="Search" style={{ width: 180 }} />
              </div>
              <div role="listbox" aria-label={place} style={{ flex: 1, overflow: "auto", borderRadius: 10, background: "color-mix(in srgb, currentColor 5%, transparent)", padding: 4 }}>
                {files.map((name, index) => (
                  <Row key={name} dim={name.includes(".")} stripe={index % 2 === 1}>
                    {name}
                  </Row>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function Row({ on, dim, stripe, onClick, children }: { on?: boolean; dim?: boolean; stripe?: boolean; onClick?: () => void; children: string }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: "5px 8px",
        borderRadius: 6,
        opacity: dim ? 0.4 : 1,
        color: on ? "#fff" : "inherit",
        background: on ? "var(--lg-accent, #0a84ff)" : stripe ? "color-mix(in srgb, currentColor 4%, transparent)" : "transparent",
      }}
    >
      {children}
    </div>
  );
}

function Chevron({ up }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "M4 10l4-4 4 4" : "M4 6l4 4 4-4"} />
    </svg>
  );
}
