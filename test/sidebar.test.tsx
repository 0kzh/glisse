import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
  type SidebarProps,
  type SidebarProviderProps,
} from "../src";

const rows = (
  <SidebarContent>
    <SidebarGroup>
      <SidebarGroupLabel>Mail</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton value="inbox" tooltip="Inbox">
              Inbox
            </SidebarMenuButton>
            <SidebarMenuBadge>12</SidebarMenuBadge>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton value="sent">Sent</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
    <SidebarGroup>
      <SidebarGroupLabel>More</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton value="help" render={<a href="/help" />}>
              Help
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </SidebarContent>
);

const App = ({ provider, children = rows, ...props }: SidebarProps & { provider?: SidebarProviderProps; children?: ReactNode }) => (
  <SidebarProvider {...provider}>
    <Sidebar aria-label="Mailboxes" {...props}>
      {children}
    </Sidebar>
    <SidebarInset>
      <SidebarTrigger />
    </SidebarInset>
  </SidebarProvider>
);

const room = () => document.querySelector(".lg-sidebar")!;
const trigger = () => screen.getByRole("button", { name: "Toggle Sidebar" });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("lists its rows under their headings, and marks the one that's open", () => {
  render(<App defaultValue="inbox" />);
  expect(screen.getByRole("navigation", { name: "Mailboxes" })).toBeTruthy();
  expect(screen.getByText("Mail")).toBeTruthy();
  expect(screen.getByText("12").className).toContain("lg-sidebar-menu-badge");
  expect(screen.getByRole("button", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("button", { name: "Sent" }).getAttribute("aria-current")).toBeNull();
});

test("draws a row as the element it's given", () => {
  render(<App />);
  const help = screen.getByRole("link", { name: "Help" });
  expect(help.getAttribute("href")).toBe("/help");
  expect(help.className).toContain("lg-sidebar-menu-button");
});

test("opens the row that's pressed", () => {
  const changed = vi.fn();
  render(<App defaultValue="inbox" onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Sent" }));
  expect(changed).toHaveBeenCalledWith("sent");
  expect(screen.getByRole("button", { name: "Sent" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(screen.getByRole("link", { name: "Help" }));
  expect(screen.getByRole("link", { name: "Help" }).getAttribute("aria-current")).toBe("page");
});

test("leaves the open row to its owner when controlled", () => {
  const changed = vi.fn();
  render(<App value="inbox" onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Sent" }));
  expect(changed).toHaveBeenCalledWith("sent");
  expect(screen.getByRole("button", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
});

test("marks a row open by isActive, without a value", () => {
  render(
    <Sidebar>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton isActive>Here</SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </Sidebar>,
  );
  expect(screen.getByRole("button", { name: "Here" }).getAttribute("aria-current")).toBe("page");
});

test("moves between rows with the arrows, across groups", () => {
  render(<App />);
  const inbox = screen.getByText("Inbox");
  const sent = screen.getByText("Sent");
  const help = screen.getByText("Help");
  inbox.focus();
  fireEvent.keyDown(inbox, { key: "ArrowDown" });
  expect(document.activeElement).toBe(sent);
  fireEvent.keyDown(sent, { key: "ArrowDown" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "ArrowDown" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "Home" });
  expect(document.activeElement).toBe(inbox);
  fireEvent.keyDown(inbox, { key: "End" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "ArrowUp" });
  expect(document.activeElement).toBe(sent);
});

test("starts open, and its trigger shows and hides it", () => {
  const changed = vi.fn();
  render(<App provider={{ onOpenChange: changed }} />);
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(room().getAttribute("data-collapsible")).toBe("offcanvas");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(trigger().getAttribute("aria-controls")).toBe(screen.getByRole("navigation").id);
  fireEvent.click(trigger());
  expect(changed).toHaveBeenLastCalledWith(false);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("starts closed with defaultOpen false", () => {
  render(<App provider={{ defaultOpen: false }} />);
  expect(room().getAttribute("data-state")).toBe("collapsed");
});

test("leaves whether it's open to its owner when controlled", () => {
  const changed = vi.fn();
  render(<App provider={{ open: true, onOpenChange: changed }} />);
  fireEvent.click(trigger());
  expect(changed).toHaveBeenCalledWith(false);
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("⌘B and Ctrl+B show and hide it, and no other chord does", () => {
  render(<App />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("collapsed");
  fireEvent.keyDown(window, { key: "B", ctrlKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
  fireEvent.keyDown(window, { key: "b" });
  fireEvent.keyDown(window, { key: "b", metaKey: true, shiftKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("takes another shortcut, or none", () => {
  const { unmount } = render(<App provider={{ shortcut: "\\" }} />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
  fireEvent.keyDown(window, { key: "\\", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("collapsed");
  unmount();
  render(<App provider={{ shortcut: false }} />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("useSidebar reaches the provider, and throws without one", () => {
  const Probe = () => {
    const { state, toggleSidebar } = useSidebar();
    return <button onClick={toggleSidebar}>{state}</button>;
  };
  render(
    <SidebarProvider>
      <Probe />
    </SidebarProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "expanded" }));
  expect(screen.getByRole("button", { name: "collapsed" })).toBeTruthy();
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Probe />)).toThrow(/SidebarProvider/);
});

test("stays open when it doesn't collapse, or has no provider", () => {
  render(<App collapsible="none" />);
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(room().getAttribute("data-collapsible")).toBe("none");
  render(<Sidebar aria-label="Alone">{rows}</Sidebar>);
  expect(screen.getByRole("navigation", { name: "Alone" }).parentElement!.getAttribute("data-collapsible")).toBe("none");
});

test("down to its icons, a row's tooltip names it while the pointer or the keyboard is on it", () => {
  render(<App collapsible="icon" provider={{ defaultOpen: false }} />);
  expect(room().getAttribute("data-collapsible")).toBe("icon");
  expect(room().getAttribute("data-state")).toBe("collapsed");
  const inbox = screen.getByRole("button", { name: "Inbox" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerEnter(inbox);
  expect(screen.getByRole("tooltip").textContent).toBe("Inbox");
  fireEvent.pointerLeave(inbox);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.focus(inbox);
  expect(screen.getByRole("tooltip")).toBeTruthy();
  fireEvent.blur(inbox);
  // Open, the label is there to read.
  fireEvent.click(trigger());
  fireEvent.pointerEnter(inbox);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

const nested = (
  <SidebarContent>
    <SidebarGroup collapsible>
      <SidebarGroupLabel>Playlists</SidebarGroupLabel>
      <SidebarGroupAction aria-label="New Playlist">+</SidebarGroupAction>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem collapsible defaultOpen={false}>
            <SidebarMenuButton>Focus</SidebarMenuButton>
            <SidebarMenuAction aria-label="Share Focus" showOnHover>
              s
            </SidebarMenuAction>
            <SidebarMenuSub>
              <SidebarMenuSubItem>
                <SidebarMenuSubButton value="deep">Deep Work</SidebarMenuSubButton>
              </SidebarMenuSubItem>
            </SidebarMenuSub>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton value="all">All</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </SidebarContent>
);

const closed = (name: string) => !!screen.getByText(name).closest("[data-lg-collapsed]");

test("a collapsible group's label shows and hides its content", () => {
  const added = vi.fn();
  render(<App>{nested}</App>);
  const label = screen.getByRole("button", { name: "Playlists" });
  expect(label.getAttribute("aria-expanded")).toBe("true");
  expect(document.getElementById(label.getAttribute("aria-controls")!)).toBeTruthy();
  expect(closed("All")).toBe(false);
  fireEvent.click(label);
  expect(label.getAttribute("aria-expanded")).toBe("false");
  expect(closed("All")).toBe(true);
  screen.getByRole("button", { name: "New Playlist" }).onclick = added;
  fireEvent.click(screen.getByRole("button", { name: "New Playlist" }));
  expect(added).toHaveBeenCalled();
  expect(label.getAttribute("aria-expanded")).toBe("false");
});

test("a row that holds others shows them on → and a press, hides them on ←, and ← from one of them goes back to it", () => {
  const changed = vi.fn();
  render(<App onValueChange={changed}>{nested}</App>);
  const focus = screen.getByText("Focus");
  const deep = screen.getByText("Deep Work");
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  expect(closed("Deep Work")).toBe(true);
  focus.focus();
  // Closed, its rows are passed over.
  fireEvent.keyDown(focus, { key: "ArrowDown" });
  expect(document.activeElement).toBe(screen.getByText("All"));
  fireEvent.keyDown(focus, { key: "ArrowRight" });
  expect(focus.getAttribute("aria-expanded")).toBe("true");
  expect(closed("Deep Work")).toBe(false);
  focus.focus();
  fireEvent.keyDown(focus, { key: "ArrowDown" });
  expect(document.activeElement).toBe(deep);
  fireEvent.keyDown(deep, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(focus);
  fireEvent.keyDown(focus, { key: "ArrowLeft" });
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(focus);
  expect(focus.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(deep);
  expect(changed).toHaveBeenCalledWith("deep");
  expect(deep.getAttribute("aria-current")).toBe("page");
  // Its chevron is named by the row, and does the same.
  const chevron = screen.getAllByRole("button", { name: "Focus" }).find((button) => button !== focus)!;
  fireEvent.click(chevron);
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  expect(screen.getByRole("button", { name: "Share Focus" }).getAttribute("data-hover")).toBe("");
});

test("a row's own open state can be controlled", () => {
  const changed = vi.fn();
  render(
    <Sidebar>
      <SidebarMenu>
        <SidebarMenuItem collapsible open={false} onOpenChange={changed}>
          <SidebarMenuButton>Focus</SidebarMenuButton>
          <SidebarMenuSub>
            <SidebarMenuSubItem>
              <SidebarMenuSubButton>Deep Work</SidebarMenuSubButton>
            </SidebarMenuSubItem>
          </SidebarMenuSub>
        </SidebarMenuItem>
      </SidebarMenu>
    </Sidebar>,
  );
  fireEvent.click(screen.getByText("Focus"));
  expect(changed).toHaveBeenCalledWith(true);
  expect(closed("Deep Work")).toBe(true);
});

test("gives the keyboard to its trigger when it goes off the edge with it", () => {
  render(<App />);
  screen.getByText("Sent").focus();
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(document.activeElement).toBe(trigger());
});

test("in a narrow provider it lies over the content, closed, and Escape, its scrim or a row closes it", () => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  render(<App />);
  expect(room().hasAttribute("data-mobile")).toBe(true);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  trigger().focus();
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("navigation").contains(document.activeElement)).toBe(true);
  act(() => void fireEvent.keyDown(document, { key: "Escape" }));
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(document.activeElement).toBe(trigger());
  fireEvent.click(trigger());
  fireEvent.click(document.querySelector(".lg-sidebar-scrim")!);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  fireEvent.click(trigger());
  fireEvent.click(screen.getByText("Sent"));
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(screen.getByText("Sent").getAttribute("aria-current")).toBe("page");
});

test("crossing its breakpoint as it's resized changes the layout at once, without the slide", () => {
  const observers: ResizeObserverCallback[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(900);
  render(<App />);
  const wrapper = room().parentElement!;
  expect(room().hasAttribute("data-mobile")).toBe(false);

  width.mockReturnValue(400);
  for (const observer of observers) observer([], {} as ResizeObserver);
  // No act(): the layout is already the narrow one when the observer returns.
  expect(room().hasAttribute("data-mobile")).toBe(true);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(wrapper.hasAttribute("data-resizing")).toBe(true);
  frames.shift()!(0);
  frames.shift()!(0);
  expect(wrapper.hasAttribute("data-resizing")).toBe(false);

  // A resize that stays on one side of it changes nothing.
  width.mockReturnValue(380);
  for (const observer of observers) observer([], {} as ResizeObserver);
  expect(wrapper.hasAttribute("data-resizing")).toBe(false);
});

test("keeps a trigger written in the sidebar out of the panel that slides away", () => {
  render(
    <SidebarProvider>
      <Sidebar aria-label="Mail">
        <SidebarHeader>
          <SidebarTrigger />
        </SidebarHeader>
      </Sidebar>
      <SidebarInset />
    </SidebarProvider>,
  );
  const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
  const panel = screen.getByRole("navigation", { name: "Mail" });
  expect(panel.contains(trigger)).toBe(false);
  expect(trigger.parentElement!.className).toBe("lg-sidebar-bar");
  expect(panel.parentElement!.contains(trigger)).toBe(true);
  // Its room in the header stays.
  expect(panel.querySelector(".lg-sidebar-trigger-slot")).not.toBeNull();
  fireEvent.click(trigger);
  expect(panel.parentElement!.getAttribute("data-state")).toBe("collapsed");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  expect(panel.parentElement!.getAttribute("data-state")).toBe("expanded");
});
