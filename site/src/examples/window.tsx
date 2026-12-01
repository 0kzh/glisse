import {
  Button,
  Checkbox,
  Dialog,
  Glass,
  Progress,
  RadioGroup,
  SearchField,
  SegmentedControl,
  Select,
  Sheet,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Slider,
  Stepper,
  Switch,
  Toolbar,
} from "glisse";
import { useState, type CSSProperties } from "react";

const icon = (d: string) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const groups = [
  {
    title: "Library",
    items: [
      { value: "controls", label: "Controls", icon: icon("M3 6h6M13 6h2M3 12h2M9 12h6M11 4v4M7 10v4") },
      { value: "sheet", label: "Sheet", icon: icon("M3 4.5h12v9H3zM3 10.5h12") },
      { value: "dialog", label: "Dialog", icon: icon("M3 4h12v8H8l-3 2.5V12H3zM9 6.5v2.5M9 10.2v.1") },
    ],
  },
  {
    title: "Favourites",
    items: [
      { value: "recents", label: "Recents", icon: icon("M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM9 6v3l2 1.5") },
      { value: "trash", label: "Trash", icon: icon("M4 5.5h10M7 5.5V4h4v1.5M5.5 5.5l.5 9h6l.5-9") },
    ],
  },
];

const row: CSSProperties = { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" };

export default function Example() {
  const [page, setPage] = useState<string | null>("controls");
  const [view, setView] = useState("grid");
  const [count, setCount] = useState(3);
  const [sheet, setSheet] = useState(false);
  const [alert, setAlert] = useState(false);

  return (
    <div style={{ display: "flex", gap: 12, width: "min(100%, 680px)", height: 480, textAlign: "start" }}>
      <Sidebar aria-label="Library" style={{ width: 180 }} value={page} onValueChange={setPage}>
        <SidebarContent>
          {groups.map((group) => (
            <SidebarGroup key={group.title}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.value}>
                      <SidebarMenuButton value={item.value}>
                        {item.icon}
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
        <Toolbar
          aria-label="Controls"
          items={[
            [
              { label: "Back", icon: icon("M11 4 6 9l5 5") },
              { label: "Forward", icon: icon("m7 4 5 5-5 5"), disabled: true },
            ],
            "spacer",
            [
              { label: "Grid", icon: icon("M3.5 3.5h4v4h-4zM10.5 3.5h4v4h-4zM3.5 10.5h4v4h-4zM10.5 10.5h4v4h-4z"), pressed: view === "grid", onSelect: () => setView("grid") },
              { label: "List", icon: icon("M6.5 5h8M6.5 9h8M6.5 13h8M3.5 5h.01M3.5 9h.01M3.5 13h.01"), pressed: view === "list", onSelect: () => setView("list") },
            ],
            [{ label: "Add", icon: icon("M9 3.5v11M3.5 9h11"), onSelect: () => setSheet(true) }],
            <SearchField aria-label="Search" placeholder="Search" style={{ width: 130 }} />,
          ]}
        />
        <Glass style={{ borderRadius: 24, padding: 20, display: "grid", gap: 16, fontSize: 14 }}>
          <div style={row}>
            <label style={row}>
              Switch <Switch defaultChecked />
            </label>
            <label style={{ ...row, gap: 8 }}>
              <Checkbox defaultChecked /> Checkbox
            </label>
            <span style={{ ...row, gap: 8 }}>
              Count {count} <Stepper aria-label="Count" value={count} onValueChange={setCount} min={0} max={9} />
            </span>
          </div>
          <RadioGroup
            aria-label="Radio"
            orientation="horizontal"
            defaultValue="two"
            items={[
              { value: "one", label: "One" },
              { value: "two", label: "Two" },
              { value: "three", label: "Three" },
            ]}
          />
          <div style={row}>
            <Select
              aria-label="Pop-up"
              items={[
                { value: "auto", label: "Automatic" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
            <SegmentedControl
              aria-label="Range"
              defaultValue="day"
              items={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
              ]}
            />
          </div>
          <Slider aria-label="Volume" defaultValue={40} />
          <Progress aria-label="Progress" value={0.4} style={{ maxWidth: "none" }} />
          <div style={row}>
            <Button onClick={() => setSheet(true)}>Show Sheet</Button>
            <Button onClick={() => setAlert(true)}>Show Alert</Button>
            <Button variant="filled">Prominent</Button>
          </div>
        </Glass>
      </div>
      <Sheet aria-label="New folder" open={sheet} onOpenChange={setSheet}>
        <h3 style={{ margin: "0 0 4px" }}>New Folder</h3>
        <p style={{ margin: "0 0 16px", opacity: 0.7 }}>Drag it down, or press Escape, to close it.</p>
        <div style={{ ...row, justifyContent: "flex-end" }}>
          <Button onClick={() => setSheet(false)}>Cancel</Button>
          <Button variant="filled" onClick={() => setSheet(false)}>
            Create
          </Button>
        </div>
      </Sheet>
      <Dialog
        open={alert}
        onOpenChange={setAlert}
        title="Delete “Notes”?"
        description="This item will be deleted immediately. You can’t undo this action."
        actions={
          <>
            <Button onClick={() => setAlert(false)}>Cancel</Button>
            <Button destructive onClick={() => setAlert(false)}>
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}
