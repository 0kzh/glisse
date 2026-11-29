import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test, vi } from "vitest";

import { Toolbar, ToolbarTitle } from "../src";

test("gathers buttons into groups of glass, and leaves anything else as it is", () => {
  const onSelect = vi.fn();
  render(
    <Toolbar
      aria-label="Library"
      items={[
        [
          { label: "Back", icon: <svg />, onSelect },
          { label: "Forward", icon: <svg />, disabled: true },
        ],
        <strong>Library</strong>,
        "spacer",
        [{ label: "Done" }],
        <input aria-label="Search" />,
      ]}
    />,
  );
  const bar = screen.getByRole("toolbar", { name: "Library" });
  const groups = screen.getAllByRole("group");
  expect(groups).toHaveLength(2);
  expect(groups[0]!.className).toBe("lg-glass lg-toolbar-group");
  expect(groups[0]!.querySelectorAll("button")).toHaveLength(2);
  expect(bar.querySelector(".lg-toolbar-spacer")).toBeTruthy();
  expect(screen.getByText("Library").parentElement!.className).toBe("lg-toolbar-slot");

  // An icon's button is named by its label; one without an icon shows it.
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(onSelect).toHaveBeenCalledOnce();
  expect((screen.getByRole("button", { name: "Forward" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Done" }).textContent).toBe("Done");
});

test("marks a button that's switched on", () => {
  render(<Toolbar items={[[{ label: "Grid", icon: <svg />, pressed: true }, { label: "List", icon: <svg />, pressed: false }]]} />);
  expect(screen.getByRole("button", { name: "Grid", pressed: true })).toBeTruthy();
  expect(screen.getByRole("button", { name: "List", pressed: false })).toBeTruthy();
});

test("a button with somewhere to go is a link, and the arrows reach it", () => {
  render(<Toolbar items={[[{ label: "Back" }, { label: "Source", icon: <svg />, href: "https://example.com", target: "_blank" }]]} />);
  const link = screen.getByRole("link", { name: "Source" }) as HTMLAnchorElement;
  expect(link.href).toBe("https://example.com/");
  expect(link.target).toBe("_blank");
  expect(link.rel).toBe("noopener");
  screen.getByRole("button", { name: "Back" }).focus();
  fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(link);
});

test("the arrows move between its buttons, past disabled ones, and leave a field's arrows alone", () => {
  render(
    <Toolbar
      items={[
        [{ label: "Back" }, { label: "Forward", disabled: true }],
        [{ label: "Share" }],
        <input aria-label="Search" />,
      ]}
    />,
  );
  const back = screen.getByRole("button", { name: "Back" });
  back.focus();
  fireEvent.keyDown(back, { key: "ArrowRight" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Share" }));
  fireEvent.keyDown(document.activeElement!, { key: "Home" });
  expect(document.activeElement).toBe(back);

  const field = screen.getByLabelText("Search");
  field.focus();
  expect(fireEvent.keyDown(field, { key: "ArrowLeft" })).toBe(true);
  expect(document.activeElement).toBe(field);
});

test("each of its buttons is a stop for Tab, and its arrows follow the page's direction", () => {
  const { container } = render(
    <Toolbar items={[[{ label: "Back", disabled: true }, { label: "Forward" }], [{ label: "Share" }]]} />,
  );
  // A disabled button is no stop, as nowhere else.
  const stops = () => screen.getAllByRole("button").filter((button) => button.tabIndex === 0 && !button.matches(":disabled")).map((button) => button.textContent);
  expect(stops()).toEqual(["Forward", "Share"]);
  const share = screen.getByRole("button", { name: "Share" });
  share.focus();
  expect(stops()).toEqual(["Forward", "Share"]);

  (container.firstElementChild as HTMLElement).style.direction = "rtl";
  fireEvent.keyDown(share, { key: "ArrowRight" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Forward" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(share);
});

test("a title is a line of text, with a second under it only if there's one to show", () => {
  const { rerender } = render(<Toolbar items={[<ToolbarTitle title="Desktop" subtitle="8 items" data-testid="title" className="mine" />]} />);
  const title = screen.getByTestId("title");
  expect(title.className).toBe("lg-toolbar-title mine");
  expect(title.parentElement!.className).toBe("lg-toolbar-slot");
  expect([...title.children].map((line) => [line.className, line.textContent])).toEqual([
    ["lg-toolbar-title-text", "Desktop"],
    ["lg-toolbar-subtitle", "8 items"],
  ]);
  // The element's own title attribute isn't the window's.
  expect(title.getAttribute("title")).toBeNull();

  rerender(<Toolbar items={[<ToolbarTitle title="Desktop" data-testid="title" />]} />);
  expect(screen.getByTestId("title").children).toHaveLength(1);
});

test("a title hands its element to a ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<ToolbarTitle ref={ref} title="Recents" />);
  expect(ref.current).toBe(document.querySelector(".lg-toolbar-title"));
});

test("a key's press lights the button it's on, and its group with it", () => {
  render(<Toolbar items={[[{ label: "Back" }, { label: "Forward", href: "/next" }], [{ label: "Share" }]]} />);
  const back = screen.getByRole("button", { name: "Back" });
  const share = screen.getByRole("button", { name: "Share" });
  fireEvent.keyDown(back, { key: "Enter" });
  expect(back.hasAttribute("data-pressed")).toBe(true);
  expect(back.parentElement!.hasAttribute("data-pressed")).toBe(true);
  expect(share.parentElement!.hasAttribute("data-pressed")).toBe(false);
  // Moved off, the key comes up somewhere else: it's let go.
  fireEvent.focusOut(back);
  fireEvent.keyUp(window, { key: "Enter" });
  // Space scrolls the page from a link; it presses nothing.
  const forward = screen.getByRole("link", { name: "Forward" });
  fireEvent.keyDown(forward, { key: " " });
  expect(forward.hasAttribute("data-pressed")).toBe(false);
});
