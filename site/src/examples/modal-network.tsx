import { Button, Checkbox, Dialog, Input, Modal, Select, Switch } from "glisse";
import { type CSSProperties, useState } from "react";

const panes = ["TCP/IP", "DNS", "WINS", "802.1X", "Proxies", "Hardware"];

const row: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 44, padding: "0 12px" };
const group: CSSProperties = { borderRadius: 12, background: "color-mix(in srgb, currentColor 5%, transparent)", marginBottom: 16 };
const rule: CSSProperties = { height: 1, margin: "0 12px", background: "color-mix(in srgb, currentColor 10%, transparent)" };

/** System Settings → Wi-Fi → Details…: a sidebar of panes, a form beside it, and a footer with a button at each end. */
export default function Example() {
  const [open, setOpen] = useState(false);
  const [pane, setPane] = useState("TCP/IP");
  const [forget, setForget] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Details…</Button>
      <Modal
        size="sm"
        open={open}
        onOpenChange={setOpen}
        aria-label="Wi-Fi details"
        closeButton={false}
        style={{ "--lg-modal-width": "680px" } as CSSProperties}
        footer={
          <>
            <Button style={{ marginInlineEnd: "auto" }} onClick={() => setForget(true)}>Forget This Network…</Button>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="filled" onClick={() => setOpen(false)}>OK</Button>
          </>
        }
      >
        <div style={{ display: "flex", gap: 20, height: 380 }}>
          <nav aria-label="Panes" style={{ flex: "none", width: 150, display: "flex", flexDirection: "column", gap: 2 }}>
            {panes.map((name) => (
              <button
                key={name}
                type="button"
                aria-current={name === pane}
                onClick={() => setPane(name)}
                style={{
                  all: "unset",
                  boxSizing: "border-box",
                  padding: "6px 10px",
                  borderRadius: 8,
                  font: "inherit",
                  fontSize: 13,
                  cursor: "default",
                  color: name === pane ? "#fff" : "inherit",
                  background: name === pane ? "var(--lg-accent, #0a84ff)" : "transparent",
                }}
              >
                {name}
              </button>
            ))}
          </nav>
          <div style={{ flex: 1, minWidth: 0, overflow: "auto", fontSize: 13 }}>
            <div role="heading" aria-level={2} style={{ margin: "4px 0 12px", fontSize: 15, fontWeight: 600 }}>{pane}</div>
            <div style={group}>
              <label style={row}>
                Configure IPv4 <Select aria-label="Configure IPv4" defaultValue="dhcp" items={[{ value: "dhcp", label: "Using DHCP" }, { value: "manual", label: "Manually" }]} />
              </label>
              <div style={rule} />
              <label style={row}>
                IP address <Input aria-label="IP address" defaultValue="192.168.1.24" style={{ width: 180 }} />
              </label>
              <div style={rule} />
              <label style={row}>
                Router <Input aria-label="Router" defaultValue="192.168.1.1" style={{ width: 180 }} />
              </label>
            </div>
            <div style={group}>
              <label style={row}>
                Limit IP address tracking <Switch aria-label="Limit IP address tracking" defaultChecked />
              </label>
              <div style={rule} />
              <label style={row}>
                Low data mode <Switch aria-label="Low data mode" />
              </label>
              <div style={rule} />
              <label style={{ ...row, justifyContent: "flex-start", gap: 8 }}>
                <Checkbox defaultChecked /> Automatically join this network
              </label>
            </div>
          </div>
        </div>
      </Modal>
      <Dialog
        open={forget}
        onOpenChange={setForget}
        title="Forget “Studio”?"
        description="Your Mac and other devices using iCloud Keychain will no longer join this network."
        actions={
          <>
            <Button onClick={() => setForget(false)}>Cancel</Button>
            <Button destructive onClick={() => { setForget(false); setOpen(false); }}>Forget</Button>
          </>
        }
      />
    </>
  );
}
