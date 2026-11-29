import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Button, Dialog, Input, Modal, SegmentedControl, Select, Stepper } from "../src";

beforeEach(() => void vi.useFakeTimers());
// The springs share a frame: one left in flight would hold up the next test's.
afterEach(async () => {
  // Taken down on this clock too: a spring that starts as a control goes would wait on the real one.
  cleanup();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  vi.useRealTimers();
});

const settle = () => act(() => vi.advanceTimersByTimeAsync(2000));
const modal = () => document.querySelector<HTMLDialogElement>("dialog.lg-modal")!;

test("closed, it holds nothing; open, it's a modal dialog named by its title, what it holds ahead of its footer and its bar", async () => {
  const { rerender } = render(<Modal title="New project" footer={<button>Create</button>}>Fields</Modal>);
  expect(modal().open).toBe(false);
  expect(screen.queryByText("New project")).toBeNull();

  rerender(<Modal open title="New project" footer={<button>Create</button>}>Fields</Modal>);
  expect(modal().open).toBe(true);
  expect(screen.getByRole("dialog", { name: "New project" })).toBe(modal());
  const card = document.querySelector(".lg-modal-card")!;
  expect([...card.children].map((child) => child.className)).toEqual(["lg-scroll lg-modal-scroll", "lg-modal-footer", "lg-sheet-bar lg-modal-bar"]);
  expect(screen.getByText("Fields").className).toBe("lg-modal-body");
  expect(screen.getByRole("button", { name: "Create" }).parentElement!.className).toBe("lg-modal-footer");
  expect(document.documentElement.style.overflow).toBe("hidden");

  rerender(<Modal open={false} title="New project" />);
  await settle();
  expect(modal().open).toBe(false);
  expect(screen.queryByText("New project")).toBeNull();
  expect(document.documentElement.style.overflow).toBe("");
});

test("its close button, Escape and a press outside ask it to close; not dismissible, only its close button does", () => {
  const onOpenChange = vi.fn();
  const { rerender } = render(<Modal open onOpenChange={onOpenChange} title="New project" />);
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  const escape = new Event("cancel", { cancelable: true });
  act(() => void modal().dispatchEvent(escape));
  expect(escape.defaultPrevented).toBe(true);
  fireEvent.click(document.querySelector(".lg-dialog-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(3);

  rerender(<Modal open onOpenChange={onOpenChange} title="New project" dismissible={false} />);
  act(() => void modal().dispatchEvent(new Event("cancel", { cancelable: true })));
  fireEvent.click(document.querySelector(".lg-dialog-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).toHaveBeenCalledTimes(4);
});

test("its close button is in the far corner, and the near one beside an action; without either or a title it has no bar", () => {
  const { rerender } = render(<Modal open title="New project" />);
  expect(screen.getByRole("button", { name: "Close" }).getAttribute("data-side")).toBe("far");

  rerender(<Modal open title="New project" action={<button>Done</button>} />);
  expect(screen.getByRole("button", { name: "Close" }).getAttribute("data-side")).toBe("near");
  expect(screen.getByRole("button", { name: "Done" }).parentElement!.className).toBe("lg-sheet-action");

  rerender(<Modal open closeButton={false} aria-label="Photo" />);
  expect(document.querySelector(".lg-modal-bar")).toBeNull();
  expect(screen.getByRole("dialog", { name: "Photo" })).toBe(modal());
});

test("uncontrolled, it closes itself and leaves once it has shrunk away", async () => {
  render(<Modal defaultOpen title="New project" />);
  await settle();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("New project")).toBeTruthy();
  await settle();
  expect(modal().open).toBe(false);
  expect(screen.queryByText("New project")).toBeNull();
});

test("what it holds softens under the bar once it's scrolled under it", () => {
  render(
    <Modal open title="Notes">
      Text
    </Modal>,
  );
  const body = document.querySelector<HTMLElement>(".lg-modal-body")!;
  const around = body.parentElement!;
  expect(around.className).toBe("lg-scroll lg-modal-scroll");
  expect(around.querySelectorAll(".lg-scroll-edge[data-bar]").length).toBe(1);
  // At its top, nothing lies under the bar.
  expect(around.dataset.under).toBeUndefined();

  // A little way down it softens by as much, and here (WebKit) by blurring the backdrop.
  body.scrollTop = 12;
  fireEvent.scroll(body);
  expect(around.dataset.under).toBe("");
  expect(around.style.getPropertyValue("--lg-edge-top")).toBe("0.5");
  expect(around.style.filter).toBe("");

  body.scrollTop = 300;
  fireEvent.scroll(body);
  expect(around.style.getPropertyValue("--lg-edge-top")).toBe("1");

  body.scrollTop = 0;
  fireEvent.scroll(body);
  expect(around.dataset.under).toBeUndefined();
});

test("with no bar over it, what it holds softens as it does with none", () => {
  render(
    <Modal open closeButton={false}>
      Text
    </Modal>,
  );
  expect(document.querySelectorAll(".lg-scroll-edge").length).toBe(1);
  expect(document.querySelectorAll(".lg-scroll-edge[data-bar]").length).toBe(0);
});

test("where a backdrop stops at the glass around it, what scrolls is blurred itself, for as long as there's anything to scroll", () => {
  const agent = vi
    .spyOn(navigator, "userAgent", "get")
    .mockReturnValue("Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36");
  // jsdom has no layout and reads no stylesheet: 400px of text in a 100px view, under a band 60px deep.
  const tall = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.className === "lg-modal-body" ? 400 : 0;
  });
  const view = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.className === "lg-modal-body" ? 100 : 0;
  });
  const computed = window.getComputedStyle.bind(window);
  const styled = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = computed(element, pseudo);
    const name = (element as Element).className;
    if (name === "lg-scroll-edge") return { ...style, height: "60px" } as CSSStyleDeclaration;
    return name === "lg-modal-body" ? ({ ...style, overflowY: "auto" } as CSSStyleDeclaration) : style;
  });
  const { unmount } = render(
    <Modal open title="Notes">
      Text
    </Modal>,
  );
  const body = document.querySelector<HTMLElement>(".lg-modal-body")!;
  const around = body.parentElement!;

  // On before anything scrolls, and unchanged by scrolling: the filter is never touched while a scroll runs.
  expect(around.dataset.soften).toBe("filter");
  expect(around.dataset.under).toBeUndefined();
  const id = /#(lg-scroll-\d+)/.exec(around.style.filter)?.[1];
  const filter = document.getElementById(id!)!;
  expect(filter.localName).toBe("filter");
  // One blur over the last, each more than the one before, all of the picture itself and kept to the bar's depth, and a band that ends at its foot.
  expect([...filter.querySelectorAll("feGaussianBlur")].map((blur) => [blur.getAttribute("stdDeviation"), blur.getAttribute("height")])).toEqual([
    ["1.8", "60"],
    ["4.08", "60"],
    ["7.2", "60"],
    ["12", "60"],
  ]);
  expect([...filter.querySelectorAll("feGaussianBlur")].map((blur) => blur.getAttribute("in"))).toEqual(Array(4).fill("SourceGraphic"));
  expect(filter.querySelector("feFlood")!.getAttribute("height")).toBe("60");
  const before = filter.outerHTML + around.getAttribute("style");
  body.scrollTop = 120;
  fireEvent.scroll(body);
  expect(filter.outerHTML + around.getAttribute("style")).toBe(before);
  // Only the line at the bar's foot comes with the first of it.
  expect(around.dataset.under).toBe("");

  unmount();
  expect(document.getElementById(id!)).toBeNull();
  for (const spy of [agent, tall, view, styled]) spy.mockRestore();
});

test("with nothing to scroll, what it holds isn't filtered", () => {
  const agent = vi
    .spyOn(navigator, "userAgent", "get")
    .mockReturnValue("Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36");
  render(
    <Modal open title="Notes">
      Text
    </Modal>,
  );
  agent.mockRestore();
  const around = document.querySelector<HTMLElement>(".lg-modal-body")!.parentElement!;
  expect(around.dataset.soften).toBeUndefined();
  expect(around.style.filter).toBe("");
});

test("its scroller is one of its own that starts under the bar, and each follows the other", () => {
  // 400px of text in a 100px view; the scroller is 80px tall, so 320px long: each of its px is 1.25 of the view's.
  const tall = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.className === "lg-modal-body" ? 400 : this.className === "lg-scroller" ? 320 : 0;
  });
  const view = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.className === "lg-modal-body" ? 100 : this.className === "lg-scroller" ? 80 : 0;
  });
  const computed = window.getComputedStyle.bind(window);
  const styled = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = computed(element, pseudo);
    return (element as Element).className === "lg-modal-body" ? ({ ...style, overflowY: "auto" } as CSSStyleDeclaration) : style;
  });
  render(
    <Modal open title="Notes">
      Text
    </Modal>,
  );
  const body = document.querySelector<HTMLElement>(".lg-modal-body")!;
  const scroller = body.parentElement!.querySelector<HTMLElement>(".lg-scroller")!;
  expect(body.parentElement!.dataset.soften).toBe("backdrop");
  expect(scroller.getAttribute("aria-hidden")).toBe("true");
  expect(scroller.tabIndex).toBe(-1);
  expect((scroller.firstElementChild as HTMLElement).style.height).toBe("320px");

  body.scrollTop = 150;
  fireEvent.scroll(body);
  expect(scroller.scrollTop).toBe(120);
  // Following isn't leading: the view stays where it was put.
  fireEvent.scroll(scroller);
  expect(body.scrollTop).toBe(150);

  scroller.scrollTop = 240;
  fireEvent.scroll(scroller);
  expect(body.scrollTop).toBe(300);
  for (const spy of [tall, view, styled]) spy.mockRestore();
});

test("its size is every control's inside that sets none; a control's own is its own", () => {
  render(
    <Modal open size="sm">
      <Button>Go</Button>
      <Button size="lg">Big</Button>
      <Input aria-label="Name" size="md" />
      <Select aria-label="Kind" size="sm" items={[{ value: "a", label: "A" }]} />
      <Stepper aria-label="Copies" size="sm" />
      <SegmentedControl aria-label="View" size="md" items={[{ value: "a", label: "A" }]} />
    </Modal>,
  );
  expect(modal().dataset.size).toBe("sm");
  expect(screen.getByRole("button", { name: "Go" }).hasAttribute("data-size")).toBe(false);
  expect(screen.getByRole("button", { name: "Big" }).dataset.size).toBe("lg");
  expect(screen.getByRole("textbox", { name: "Name" }).closest<HTMLElement>(".lg-input")!.dataset.size).toBe("md");
  expect(screen.getByRole("textbox", { name: "Name" }).hasAttribute("size")).toBe(false);
  expect(document.querySelector<HTMLElement>(".lg-select")!.dataset.size).toBe("sm");
  expect(document.querySelector<HTMLElement>(".lg-stepper")!.dataset.size).toBe("sm");
  expect(document.querySelector<HTMLElement>(".lg-segmented")!.dataset.size).toBe("md");
});

test("a dialog opened over it is marked as over another, to take a surface of its own; one on its own isn't", async () => {
  const { rerender } = render(
    <>
      <Modal open title="Network" />
      <Dialog open={false} title="Forget?" />
    </>,
  );
  expect(modal().hasAttribute("data-over")).toBe(false);
  rerender(
    <>
      <Modal open title="Network" />
      <Dialog open title="Forget?" />
    </>,
  );
  await settle();
  expect(document.querySelector("dialog.lg-dialog:not(.lg-modal)")!.hasAttribute("data-over")).toBe(true);
});

test("takes its header, body and footer as parts, in the order its props would put them, and a close part closes it", () => {
  const onOpenChange = vi.fn();
  render(
    <Modal open onOpenChange={onOpenChange}>
      <Modal.Header>
        <Modal.Title>Print</Modal.Title>
        <Modal.Close />
        <Modal.Action>
          <button>Done</button>
        </Modal.Action>
      </Modal.Header>
      <Modal.Body data-testid="body">Options</Modal.Body>
      <Modal.Footer>
        <Modal.Close>Cancel</Modal.Close>
      </Modal.Footer>
    </Modal>,
  );
  const root = document.querySelector("dialog.lg-modal")!;
  const card = root.querySelector(".lg-modal-card")!;
  // What it holds first, then its footer, its bar last: focus goes to what it holds.
  expect([...card.children].map((child) => child.className.split(" ").pop())).toEqual(["lg-modal-scroll", "lg-modal-footer", "lg-modal-bar"]);
  expect(root.getAttribute("aria-labelledby")).toBe(card.querySelector("h2.lg-sheet-title")!.id);
  expect(card.querySelector(".lg-modal-body")!.textContent).toBe("Options");
  expect(card.querySelector(".lg-modal-body")!.getAttribute("data-testid")).toBe("body");
  expect(card.querySelectorAll(".lg-modal-bar .lg-sheet-close").length).toBe(1);
  const cancel = [...card.querySelectorAll<HTMLElement>(".lg-modal-footer button")].find((button) => button.textContent === "Cancel")!;
  expect(cancel.classList.contains("lg-sheet-close")).toBe(false);
  fireEvent.click(cancel);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  fireEvent.click(card.querySelector(".lg-sheet-close")!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

test("with a header part its props make no bar, and what isn't a part is what it holds", () => {
  render(
    <Modal open title="Ignored" footer={<button>Create</button>}>
      <Modal.Header>
        <Modal.Title>Shown</Modal.Title>
      </Modal.Header>
      Fields
    </Modal>,
  );
  const card = document.querySelector("dialog.lg-modal .lg-modal-card")!;
  expect(card.querySelectorAll(".lg-modal-bar").length).toBe(1);
  expect(card.querySelector(".lg-sheet-title")!.textContent).toBe("Shown");
  expect(card.querySelector(".lg-sheet-close")).toBeNull();
  expect(card.querySelector(".lg-modal-body")!.textContent).toBe("Fields");
  expect(card.querySelector(".lg-modal-footer")!.textContent).toBe("Create");
});
