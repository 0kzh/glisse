import { ContextMenu } from "glisse";

export default function Example() {
  return (
    <ContextMenu
      aria-label="Photo"
      className="context-area"
      items={[
        { label: "Open" },
        { label: "Get Info" },
        { label: "Rename", onSelect: () => console.log("rename") },
        "separator",
        { label: "Duplicate" },
        { label: "Share…", disabled: true },
        "separator",
        { label: "Move to Trash", destructive: true },
      ]}
    >
      Right-click here
    </ContextMenu>
  );
}
