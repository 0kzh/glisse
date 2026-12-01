import {
  ScrollArea,
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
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

// The Menu's own ellipsis.
const ellipsis = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3" cy="8" r="1.4" />
    <circle cx="8" cy="8" r="1.4" />
    <circle cx="13" cy="8" r="1.4" />
  </svg>
);

const library = [
  { value: "recent", label: "Recently Added", d: "M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM9 6v3l2 1.5" },
  { value: "artists", label: "Artists", d: "M9 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 15c.6-2.6 2.8-4 5.5-4s4.900 1.400 5.500 4" },
  { value: "albums", label: "Albums", d: "M3.500 3.500h11v11h-11zM9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", count: 128 },
  { value: "songs", label: "Songs", d: "M7 13.500V4.500l7-1.500v9M7 13.500a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z", count: 1204 },
];

const titles: Record<string, string> = { home: "Home", radio: "Radio", recent: "Recently Added", artists: "Artists", albums: "Albums", songs: "Songs", all: "All Playlists" };

const albums = [
  { title: "Blue Hour", artist: "Nils Aster", art: "linear-gradient(160deg, #0a84ff, #5ac8fa)" },
  { title: "Paper Suns", artist: "Mira Vale", art: "linear-gradient(160deg, #ff9f0a, #ffd60a)" },
  { title: "Low Tide", artist: "The Quiet Hours", art: "linear-gradient(160deg, #30b0c7, #34c759)" },
  { title: "Night Bus", artist: "Okonkwo", art: "linear-gradient(160deg, #1c1c1e, #5e5ce6)" },
  { title: "Field Notes", artist: "Ansel Reed", art: "linear-gradient(160deg, #34c759, #a2845e)" },
  { title: "Ember", artist: "Saoirse Lund", art: "linear-gradient(160deg, #ff453a, #ff9f0a)" },
  { title: "Glasshouse", artist: "Io Park", art: "linear-gradient(160deg, #64d2ff, #bf5af2)" },
  { title: "Slow Motion", artist: "Calder", art: "linear-gradient(160deg, #ff375f, #ffd60a)" },
];

export default function Example() {
  const [page, setPage] = useState<string | null>("home");
  const [shuffle, setShuffle] = useState(false);
  return (
    <SidebarProvider breakpoint={480} shortcut={false}>
      <Sidebar aria-label="Music" value={page} onValueChange={setPage}>
        <SidebarHeader>
          <SidebarTrigger />
          <SearchField aria-label="Search" placeholder="Search" />
        </SidebarHeader>
        {/* The header is 102px deep. */}
        <ScrollArea bar={102}>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton value="home">
                      <Icon d="M3 8.500 9 3.500l6 5v6h-4v-4H7v4H3z" />
                      <span>Home</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton value="radio">
                      <Icon d="M9 10.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM5.500 12.500a5 5 0 0 1 0-7M12.500 5.500a5 5 0 0 1 0 7M3.500 14.500a8 8 0 0 1 0-11M14.500 3.500a8 8 0 0 1 0 11" />
                      <span>Radio</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup collapsible>
              <SidebarGroupLabel>Library</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {library.map((item) => (
                    <SidebarMenuItem key={item.value}>
                      <SidebarMenuButton value={item.value}>
                        <Icon d={item.d} />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                      {item.count && <SidebarMenuBadge>{item.count}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup collapsible>
              <SidebarGroupLabel>Playlists</SidebarGroupLabel>
              <SidebarGroupAction aria-label="New Playlist">
                <Icon d="M9 4v10M4 9h10" />
              </SidebarGroupAction>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton value="all">
                      <Icon d="M3.500 3.500h4v4h-4zM10.500 3.500h4v4h-4zM3.500 10.500h4v4h-4zM10.500 10.500h4v4h-4z" />
                      <span>All Playlists</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem collapsible defaultOpen={false}>
                    <SidebarMenuButton>
                      <Icon d="M2.500 5.500a1 1 0 0 1 1-1h3.500l1.500 1.500h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" />
                      <span>Focus</span>
                    </SidebarMenuButton>
                    <SidebarMenuSub>
                      {["Deep Work", "Late Night", "Rainy Day"].map((name) => (
                        <SidebarMenuSubItem key={name}>
                          <SidebarMenuSubButton value={name}>{name}</SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </ScrollArea>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg">
                <span style={{ flex: "none", display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 15, background: "#ff375f", color: "#fff", fontWeight: 600 }}>
                  K
                </span>
                <span>Kelvin</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="demo-window">
        <div className="demo">
          <Toolbar
            aria-label="Music"
            className="demo-bar"
            items={[
              [
                { label: "Back", icon: <Icon d="M11 4 6 9l5 5" /> },
                { label: "Forward", icon: <Icon d="m7 4 5 5-5 5" />, disabled: true },
              ],
              <ToolbarTitle title={titles[page ?? "home"] ?? page} />,
              "spacer",
              [
                { label: "Shuffle", icon: <Icon d="M2.5 5h2.500c3 0 4 8 7 8h3.500M13.500 11l2 2-2 2M2.5 13h2.500c1 0 1.800-.9 2.500-2M10.500 7c.5-1.100 1.100-2 2-2h3M13.500 3l2 2-2 2" />, pressed: shuffle, onSelect: () => setShuffle(!shuffle) },
                { label: "Play", icon: <Icon d="M5.500 3.500v11l9-5.500z" /> },
              ],
              [{ label: "More", icon: ellipsis }],
            ]}
          />
          <ScrollArea bar={60}>
            <div className="demo-scroll">
              <div className="demo-hero" style={{ background: "linear-gradient(135deg, #ff375f, #bf5af2 55%, #5e5ce6)" }}>
                <span>Made for You</span>
                <strong>Morning Mix</strong>
              </div>
              <h4>Recently Played</h4>
              <div className="demo-shelf">
                {albums.map((album) => (
                  <figure key={album.title}>
                    <div style={{ background: album.art }} />
                    <figcaption>
                      {album.title}
                      <span className="demo-muted">{album.artist}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </ScrollArea>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
