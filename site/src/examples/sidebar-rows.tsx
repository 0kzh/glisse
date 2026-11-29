import {
  Input,
  ScrollArea,
  SearchField,
  Sidebar,
  SidebarContent,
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
import { useState, type CSSProperties } from "react";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const people = [
  { name: "Ada Lovelace", says: "The engine is running at last.", at: "9:41", tint: "#5e5ce6" },
  { name: "Grace Hopper", says: "Found the bug. It was a moth.", at: "Yesterday", tint: "#30b0c7" },
  { name: "Alan Turing", says: "Can you prove you're not a machine?", at: "Tuesday", tint: "#ff9f0a" },
  { name: "Katherine Johnson", says: "The numbers check out.", at: "Monday", tint: "#34c759" },
  { name: "Margaret Hamilton", says: "Priority displays held. We landed.", at: "Sunday", tint: "#ff375f" },
  { name: "Edsger Dijkstra", says: "Shortest path, as promised.", at: "Saturday", tint: "#bf5af2" },
  { name: "Barbara Liskov", says: "It substitutes cleanly.", at: "Friday", tint: "#0a84ff" },
  { name: "Donald Knuth", says: "Only proved it correct, not tried it.", at: "21 Nov", tint: "#ff9f0a" },
  { name: "Hedy Lamarr", says: "Hopping frequencies again.", at: "20 Nov", tint: "#30b0c7" },
  { name: "Claude Shannon", says: "One bit at a time.", at: "18 Nov", tint: "#34c759" },
];

const lines: CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export default function Example() {
  const [open, setOpen] = useState<string | null>("Ada Lovelace");
  return (
    <SidebarProvider
      className="demo-messages"
      shortcut={false}
      breakpoint={480}
      style={{ "--lg-sidebar-width": "270px", "--lg-sidebar-selection": "var(--lg-fill)", "--lg-sidebar-selection-foreground": "#fff" } as CSSProperties}
    >
      <Sidebar aria-label="Conversations" value={open} onValueChange={setOpen}>
        <SidebarHeader>
          <SidebarTrigger />
          <SearchField aria-label="Search" placeholder="Search" />
        </SidebarHeader>
        {/* The header is 102px deep. */}
        <ScrollArea bar={102}>
          <SidebarContent>
            <SidebarMenu>
              {people.map((person) => (
                <SidebarMenuItem key={person.name}>
                  <SidebarMenuButton size="lg" value={person.name}>
                    <span style={{ flex: "none", display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 18, background: person.tint, color: "#fff", fontWeight: 600 }}>
                      {person.name[0]}
                    </span>
                    <span style={{ display: "grid", gap: 1 }}>
                      <span style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
                        <span style={{ ...lines, fontWeight: 600 }}>{person.name}</span>
                        <span style={{ flex: "none", opacity: 0.6, fontWeight: 400 }}>{person.at}</span>
                      </span>
                      <span style={{ ...lines, opacity: 0.6, fontWeight: 400 }}>{person.says}</span>
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </ScrollArea>
      </Sidebar>
      <SidebarInset className="demo-window">
        <div className="demo">
          <Toolbar
            aria-label="Conversation"
            className="demo-bar"
            items={[
              <ToolbarTitle title={open} />,
              "spacer",
              [{ label: "Video Call", icon: <Icon d="M2.500 5.500a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM11.500 8l4-2.500v7l-4-2.500" /> }],
              [{ label: "Details", icon: <Icon d="M9 15.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM9 8.500v4M9 5.500h.01" /> }],
            ]}
          />
          <ScrollArea bar={60}>
            <div className="demo-scroll demo-thread">
              <time>Yesterday 18:12</time>
              <p>Did the cards arrive?</p>
              <p data-from="me">All four boxes. Two got wet on the way, so I'm copying those out again tonight.</p>
              <p>Leave the copying to me. You should check the gearing on the mill before anything runs through it.</p>
              <p data-from="me">Already done. The third column was sticking.</p>
              <p data-from="me">A drop of oil and it carries cleanly now.</p>
              <p>Then tomorrow we find out whether any of this works.</p>
              <p data-from="me">It will work.</p>
              <time>Today 9:38</time>
              <p>Are you still at the workshop?</p>
              <p data-from="me">Yes. We fed it the first set of cards an hour ago.</p>
              <p data-from="me">It hasn't stopped since.</p>
              <p>{people.find((person) => person.name === open)?.says}</p>
              <p data-from="me">I'll be there in ten minutes.</p>
            </div>
          </ScrollArea>
          <footer className="demo-compose">
            <Input aria-label="Message" placeholder="Message" />
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
