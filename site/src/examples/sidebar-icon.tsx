import {
  ScrollArea,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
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

const places = [
  { value: "recents", label: "Recents", d: "M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM9 6v3l2 1.5" },
  { value: "desktop", label: "Desktop", d: "M2.5 4h13v8h-13zM6.5 15h5M9 12v3" },
  { value: "documents", label: "Documents", d: "M5 2.5h5.5L14 6v9.5H5zM10.5 2.5V6H14" },
  { value: "downloads", label: "Downloads", d: "M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM9 6v6M6.5 9.5 9 12l2.5-2.5" },
];

const folder = "M2.500 5.500a1 1 0 0 1 1-1h3.500l1.500 1.500h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z";
const sheet = "M5 2.500h5.500L14 6v9.500H5zM10.500 2.500V6H14";

const files = [
  { name: "Projects", at: "Today, 9:41", size: "--", folder: true },
  { name: "Screenshots", at: "Yesterday, 18:02", size: "--", folder: true },
  { name: "Invoice 2041.pdf", at: "Yesterday, 11:15", size: "184 KB", kind: "PDF Document" },
  { name: "Keynote Draft.key", at: "21 Nov 2026", size: "12.4 MB", kind: "Keynote" },
  { name: "Budget.numbers", at: "19 Nov 2026", size: "412 KB", kind: "Numbers" },
  { name: "Trip Notes.txt", at: "14 Nov 2026", size: "3 KB", kind: "Plain Text" },
  { name: "Floor Plan.png", at: "9 Nov 2026", size: "2.1 MB", kind: "PNG Image" },
  { name: "Recipe Book.pages", at: "2 Nov 2026", size: "880 KB", kind: "Pages" },
  { name: "Lease Agreement.pdf", at: "28 Oct 2026", size: "96 KB", kind: "PDF Document" },
  { name: "Harbour at Dusk.heic", at: "24 Oct 2026", size: "3.8 MB", kind: "HEIF Image" },
  { name: "Reading List.txt", at: "17 Oct 2026", size: "1 KB", kind: "Plain Text" },
  { name: "Workshop Slides.key", at: "11 Oct 2026", size: "28.6 MB", kind: "Keynote" },
  { name: "Expenses Q3.numbers", at: "2 Oct 2026", size: "256 KB", kind: "Numbers" },
  { name: "Cover Letter.pages", at: "26 Sep 2026", size: "140 KB", kind: "Pages" },
  { name: "Boarding Pass.pdf", at: "19 Sep 2026", size: "72 KB", kind: "PDF Document" },
  { name: "Garden Sketch.png", at: "8 Sep 2026", size: "1.2 MB", kind: "PNG Image" },
];

export default function Example() {
  const [place, setPlace] = useState<string | null>("desktop");
  const [view, setView] = useState("list");
  return (
    <SidebarProvider defaultOpen={false} shortcut={false} breakpoint={0}>
      <Sidebar aria-label="Places" collapsible="icon" value={place} onValueChange={setPlace}>
        <SidebarHeader>
          <SidebarTrigger />
        </SidebarHeader>
        {/* The header is 54px deep. */}
        <ScrollArea bar={54}>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Favourites</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {places.map((item) => (
                    <SidebarMenuItem key={item.value}>
                      <SidebarMenuButton value={item.value} tooltip={item.label}>
                        <Icon d={item.d} />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </ScrollArea>
      </Sidebar>
      <SidebarInset className="demo-window">
        <div className="demo">
          <Toolbar
            aria-label="Folder"
            className="demo-bar"
            items={[
              [
                { label: "Back", icon: <Icon d="M11 4 6 9l5 5" /> },
                { label: "Forward", icon: <Icon d="m7 4 5 5-5 5" />, disabled: true },
              ],
              <ToolbarTitle title={places.find((item) => item.value === place)?.label} subtitle={`${files.length} items`} />,
              "spacer",
              [
                { label: "Icons", icon: <Icon d="M3.500 3.500h4v4h-4zM10.500 3.500h4v4h-4zM3.500 10.500h4v4h-4zM10.500 10.500h4v4h-4z" />, pressed: view === "icons", onSelect: () => setView("icons") },
                { label: "List", icon: <Icon d="M6.500 5h8M6.500 9h8M6.500 13h8M3.500 5h.01M3.500 9h.01M3.500 13h.01" />, pressed: view === "list", onSelect: () => setView("list") },
                { label: "Columns", icon: <Icon d="M3 3.500h12v11H3zM7 3.500v11M11 3.500v11" />, pressed: view === "columns", onSelect: () => setView("columns") },
              ],
              [
                { label: "Share", icon: <Icon d="M9 11V2.500M6 5l3-3 3 3M4.500 8.500v6h9v-6" /> },
                { label: "Search", icon: <Icon d="M8 13A5 5 0 1 0 8 3a5 5 0 0 0 0 10zM11.500 11.500 15 15" /> },
              ],
            ]}
          />
          <ScrollArea bar={60}>
            <div className="demo-scroll">
              <table className="demo-files">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Date Modified</th>
                    <th>Size</th>
                    <th>Kind</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((file) => (
                    <tr key={file.name}>
                      <td>
                        <Icon d={file.folder ? folder : sheet} />
                        {file.name}
                      </td>
                      <td>{file.at}</td>
                      <td>{file.size}</td>
                      <td>{file.folder ? "Folder" : file.kind}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollArea>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
