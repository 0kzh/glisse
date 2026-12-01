import { Button, Input, Modal, Progress, RadioGroup, SegmentedControl, Switch } from "glisse";
import { type CSSProperties, useEffect, useState } from "react";

const steps = ["Account", "Sign in", "Apps", "Setting up"];
const apps = ["Mail", "Contacts", "Calendars", "Reminders", "Notes"];

/** Internet Accounts → Add Account…: steps that change the modal's size, a segmented control in its bar, and a last step that can't be dismissed. */
export default function Example() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState("personal");
  const [done, setDone] = useState(0);
  const busy = step === 3 && done < 1;
  useEffect(() => {
    if (step !== 3) return setDone(0);
    const timer = setInterval(() => setDone((now) => Math.min(1, now + 0.04)), 100);
    return () => clearInterval(timer);
  }, [step]);
  const close = (next: boolean) => {
    setOpen(next);
    if (next) setStep(0);
  };
  return (
    <>
      <Button onClick={() => close(true)}>Add Account…</Button>
      <Modal
        size="sm"
        open={open}
        onOpenChange={close}
        aria-label="Add account"
        dismissible={!busy}
        closeButton={!busy}
        title={
          step < 3 ? (
            <SegmentedControl
              aria-label="Kind of account"
              value={kind}
              onValueChange={setKind}
              items={[{ value: "personal", label: "Personal" }, { value: "work", label: "Work" }]}
            />
          ) : (
            "Setting up"
          )
        }
        style={{ "--lg-modal-width": step === 2 ? "520px" : "420px" } as CSSProperties}
        footer={
          <>
            <span style={{ marginInlineEnd: "auto", alignSelf: "center", fontSize: 12, opacity: 0.6 }}>
              Step {step + 1} of {steps.length}
            </span>
            {step > 0 && step < 3 && <Button onClick={() => setStep(step - 1)}>Back</Button>}
            {step < 3 ? (
              <Button variant="filled" onClick={() => setStep(step + 1)}>Continue</Button>
            ) : (
              <Button variant="filled" disabled={busy} onClick={() => close(false)}>Done</Button>
            )}
          </>
        }
      >
        {step === 0 && (
          <RadioGroup
            aria-label="Provider"
            defaultValue="icloud"
            items={["iCloud", "Microsoft Exchange", "Google", "Yahoo", "Other…"].map((label) => ({ value: label.toLowerCase(), label }))}
          />
        )}
        {step === 1 && (
          <div style={{ display: "grid", gap: 10 }}>
            <Input aria-label="Email" type="email" placeholder="Email" autoFocus />
            <Input aria-label="Password" type="password" placeholder="Password" />
          </div>
        )}
        {step === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px" }}>
            {apps.map((name) => (
              <label key={name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
                {name} <Switch aria-label={name} defaultChecked />
              </label>
            ))}
          </div>
        )}
        {step === 3 && (
          <div style={{ display: "grid", gap: 12, justifyItems: "center", padding: "12px 0" }}>
            <Progress aria-label="Setting up" value={done} style={{ width: "100%" }} />
            <span style={{ fontSize: 13, opacity: 0.6 }}>{busy ? "Fetching your mail…" : "Your account is ready."}</span>
          </div>
        )}
      </Modal>
    </>
  );
}
