import {
  ScrollArea,
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Toolbar,
  ToolbarTitle,
} from "glisse";
import { useState } from "react";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const folder = "M2.500 5.500a1 1 0 0 1 1-1h3.500l1.500 1.500h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z";

const groups = [
  { title: "iCloud", folders: ["All iCloud", "Notes", "Recipes", "Travel", "Reading", "Work", "Garden", "House"] },
  { title: "On My Mac", folders: ["Drafts", "Receipts", "Sketches", "Meeting Notes", "Lists", "Journal", "Archive"] },
  { title: "Shared", folders: ["Family", "Book Club", "Allotment", "Road Trip"] },
];

export default function Example() {
  const [open, setOpen] = useState<string | null>("Notes");
  const [sought, setSought] = useState("");
  const shown = groups
    .map((group) => ({ ...group, folders: group.folders.filter((name) => name.toLowerCase().includes(sought.trim().toLowerCase())) }))
    .filter((group) => group.folders.length);
  return (
    <SidebarProvider breakpoint={480} shortcut={false}>
      <Sidebar aria-label="Folders" value={open} onValueChange={setOpen}>
        <SidebarHeader>
          <SidebarTrigger />
          <SearchField aria-label="Find a folder" placeholder="Search" value={sought} onValueChange={setSought} />
        </SidebarHeader>
        {/* The header is 102px deep. */}
        <ScrollArea bar={102}>
          <SidebarContent>
            {shown.map((group) => (
              <SidebarGroup key={group.title}>
                <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.folders.map((name, index) => (
                      <SidebarMenuItem key={name}>
                        <SidebarMenuButton value={name}>
                          <Icon d={folder} />
                          <span>{name}</span>
                        </SidebarMenuButton>
                        <SidebarMenuBadge>{3 + ((index * 7 + name.length) % 24)}</SidebarMenuBadge>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </ScrollArea>
      </Sidebar>
      <SidebarInset className="demo-window">
        <div className="demo">
          <Toolbar aria-label="Folder" className="demo-bar" items={[<ToolbarTitle title={open} subtitle="iCloud" />, "spacer", [{ label: "New Note", icon: <Icon d="M9 3.500v11M3.500 9h11" /> }]]} />
          <ScrollArea bar={60}>
            <div className="demo-scroll">
              <p className="demo-muted">Scroll the folders: they pass up behind the search field and go out of focus there.</p>
            </div>
          </ScrollArea>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
