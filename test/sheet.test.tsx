import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Sheet } from "../src";

beforeEach(() => void vi.useFakeTimers());
// The springs share a frame: one left in flight would hold up the next test's.
afterEach(async () => {
  // Taken down on this clock too: a spring that starts as a control goes would wait on the real one.
  cleanup();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  vi.useRealTimers();
});

const settle = () => act(() => vi.advanceTimersByTimeAsync(2000));
const dialog = () => document.querySelector<HTMLDialogElement>("dialog.lg-sheet")!;
const panel = () => document.querySelector<HTMLElement>(".lg-sheet-panel")!;

// A drag by the panel, a move every 16 ms: `step` pixels down each time.
async function drag(step: number, moves: number) {
  let y = 100;
  fireEvent.pointerDown(panel(), { pointerId: 1, isPrimary: true, button: 0, clientY: y });
  for (let i = 0; i < moves; i++) {
    await act(() => vi.advanceTimersByTimeAsync(16));
    fireEvent.pointerMove(window, { pointerId: 1, clientY: (y += step) });
  }
  fireEvent.pointerUp(window, { pointerId: 1, clientY: y });
}

test("closed, it holds nothing and isn't shown", () => {
  render(<Sheet aria-label="Share">Photos</Sheet>);
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Photos")).toBeNull();
});

test("open, it's a modal dialog with what it holds, and the page behind doesn't scroll", async () => {
  const { rerender } = render(
    <Sheet aria-label="Share" open>
      Photos
    </Sheet>,
  );
  expect(dialog().open).toBe(true);
  expect(screen.getByRole("dialog", { name: "Share" })).toBe(dialog());
  expect(screen.getByText("Photos")).toBeTruthy();
  expect(document.documentElement.style.overflow).toBe("hidden");

  rerender(
    <Sheet aria-label="Share" open={false}>
      Photos
    </Sheet>,
  );
  await settle();
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Photos")).toBeNull();
  expect(document.documentElement.style.overflow).toBe("");
});

test("stays open through a strict mount", async () => {
  render(
    <StrictMode>
      <Sheet aria-label="Share" defaultOpen>
        Photos
      </Sheet>
    </StrictMode>,
  );
  await settle();
  expect(dialog().open).toBe(true);
});

test("Escape and a press outside ask it to close, unless it isn't dismissible", async () => {
  const onOpenChange = vi.fn();
  const { rerender } = render(
    <Sheet aria-label="Share" open onOpenChange={onOpenChange}>
      Photos
    </Sheet>,
  );
  const escape = new Event("cancel", { cancelable: true });
  act(() => void dialog().dispatchEvent(escape));
  expect(escape.defaultPrevented).toBe(true);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  fireEvent.click(document.querySelector(".lg-sheet-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);
  // Its owner hasn't closed it, so it stays.
  await settle();
  expect(dialog().open).toBe(true);

  rerender(
    <Sheet aria-label="Share" open onOpenChange={onOpenChange} dismissible={false}>
      Photos
    </Sheet>,
  );
  act(() => void dialog().dispatchEvent(new Event("cancel", { cancelable: true })));
  fireEvent.click(document.querySelector(".lg-sheet-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

test("uncontrolled, it closes itself and leaves once it has slid away", async () => {
  render(
    <Sheet aria-label="Share" defaultOpen>
      Photos
    </Sheet>,
  );
  fireEvent.click(document.querySelector(".lg-sheet-scrim")!);
  expect(screen.getByText("Photos")).toBeTruthy();
  await settle();
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Photos")).toBeNull();
});

test("a drag follows the pointer, closes it when let go far enough down, and springs back from less", async () => {
  const onOpenChange = vi.fn();
  render(
    <Sheet aria-label="Share" open onOpenChange={onOpenChange}>
      Photos
    </Sheet>,
  );
  await settle();

  // A slow drag of 6 px past the slop: under a quarter of the way out.
  await drag(1, 10);
  expect(onOpenChange).not.toHaveBeenCalled();
  await settle();
  expect(panel().style.transform).toBe("translateY(0px)");

  // A slow drag of 36 px: over a quarter of the way.
  fireEvent.pointerDown(panel(), { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 110 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 136 });
  // 36 px under the pointer, less the 4 it takes to know it for a drag.
  expect(panel().style.transform).toBe("translateY(32px)");
  expect(panel().hasAttribute("data-dragging")).toBe(true);
  await act(() => vi.advanceTimersByTimeAsync(300));
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 136 });
  expect(panel().hasAttribute("data-dragging")).toBe(false);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test("let go of, it springs from where it was dragged to, not from where the drag began", async () => {
  render(
    <Sheet aria-label="Share" open>
      Photos
    </Sheet>,
  );
  await settle();
  // A slow drag of 6 px past the slop: it goes back to where it was.
  await drag(1, 10);
  expect(panel().style.transform).toBe("translateY(6px)");
  await act(() => vi.advanceTimersByTimeAsync(16));
  const y = Number(/translateY\((.+)px\)/.exec(panel().style.transform)![1]);
  expect(y).toBeGreaterThan(3);
  expect(y).toBeLessThan(8);
  await settle();
  expect(panel().style.transform).toBe("translateY(0px)");
});

test("a close button closes it, dismissible or not, and its title names it", async () => {
  const onOpenChange = vi.fn();
  render(
    <Sheet title="Share album" closeButton action={<button>Done</button>} dismissible={false} open onOpenChange={onOpenChange}>
      Photos
    </Sheet>,
  );
  await settle();
  expect(screen.getByRole("dialog", { name: "Share album" })).toBe(dialog());
  expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
  const close = screen.getByRole("button", { name: "Close" });
  // With an action in the far corner, it's in the near one.
  expect(close.getAttribute("data-side")).toBe("near");
  fireEvent.click(close);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("without a title, a close button or an action it has no bar", async () => {
  render(
    <Sheet aria-label="Share" open>
      Photos
    </Sheet>,
  );
  await settle();
  expect(document.querySelector(".lg-sheet-bar")).toBeNull();
  expect(dialog().hasAttribute("aria-labelledby")).toBe(false);
});

test("a press that doesn't move is no drag, and nothing drags by a text field", async () => {
  const onClick = vi.fn();
  render(
    <Sheet aria-label="Share" open>
      <button onClick={onClick}>Copy</button>
      <input aria-label="Name" />
    </Sheet>,
  );
  await settle();
  const button = screen.getByRole("button", { name: "Copy" });
  fireEvent.pointerDown(button, { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 101 });
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();

  fireEvent.pointerDown(screen.getByLabelText("Name"), { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 140 });
  expect(panel().hasAttribute("data-dragging")).toBe(false);
});

test("with snap points it rests at the first, and a flick up takes it to the next and says so", async () => {
  // A window 800 tall, the panel 600 of it and 8 off its bottom edge.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(192);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
  const setActiveSnapPoint = vi.fn();
  render(
    <Sheet aria-label="Places" open snapPoints={["200px", "400px", "600px"]} setActiveSnapPoint={setActiveSnapPoint}>
      Places
    </Sheet>,
  );
  await settle();
  expect(panel().style.transform).toBe("translateY(400px)");
  expect(panel().hasAttribute("data-top")).toBe(false);

  await drag(-10, 6);
  expect(setActiveSnapPoint).toHaveBeenLastCalledWith("400px");
  await settle();
  expect(panel().style.transform).toBe("translateY(200px)");
  vi.restoreAllMocks();
});

test("its first opening is drawn ahead on an empty copy that can't be seen or reached, and never what it holds", async () => {
  render(<Sheet aria-label="Share">Photos</Sheet>);
  let drawn = 0;
  for (let i = 0; i < 60; i++) {
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(screen.queryByText("Photos")).toBeNull();
    expect(dialog().open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    if (!panel()) continue;
    drawn++;
    expect(dialog().hasAttribute("data-ahead")).toBe(true);
    expect(dialog().inert).toBe(true);
    expect(dialog().getAttribute("aria-hidden")).toBe("true");
  }
  expect(drawn).toBeGreaterThan(0);
  expect(panel()).toBeNull();
  expect(dialog().hasAttribute("data-ahead")).toBe(false);
  expect(dialog().inert).toBe(false);
  expect(dialog().hasAttribute("aria-hidden")).toBe(false);
});

test("opened while it's drawn ahead, the real one takes the copy's place", async () => {
  const { rerender } = render(<Sheet aria-label="Share">Photos</Sheet>);
  for (let i = 0; i < 60 && !panel(); i++) await act(() => vi.advanceTimersByTimeAsync(20));
  expect(dialog().hasAttribute("data-ahead")).toBe(true);
  rerender(
    <Sheet aria-label="Share" open>
      Photos
    </Sheet>,
  );
  expect(dialog().open).toBe(true);
  expect(dialog().hasAttribute("data-ahead")).toBe(false);
  expect(dialog().inert).toBe(false);
  expect(screen.getByText("Photos")).toBeTruthy();
  await settle();
  expect(panel().style.transform).toBe("translateY(0px)");
});

test("with heights to move between, the grabber is a button that steps through them, after what the sheet holds", async () => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(192);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
  const setActiveSnapPoint = vi.fn();
  const { rerender } = render(
    <Sheet aria-label="Places" open snapPoints={["200px", "600px"]} setActiveSnapPoint={setActiveSnapPoint}>
      <button>First</button>
    </Sheet>,
  );
  await settle();
  const grabber = screen.getByRole("button", { name: "Resize" });
  expect(screen.getAllByRole("button")).toEqual([screen.getByRole("button", { name: "First" }), grabber]);
  fireEvent.click(grabber);
  expect(setActiveSnapPoint).toHaveBeenLastCalledWith("600px");
  await settle();
  expect(panel().style.transform).toBe("translateY(0px)");
  fireEvent.click(grabber);
  expect(setActiveSnapPoint).toHaveBeenLastCalledWith("200px");
  await settle();
  expect(panel().style.transform).toBe("translateY(400px)");

  // With one height, or none, it's only a mark.
  rerender(
    <Sheet aria-label="Places" open>
      <button>First</button>
    </Sheet>,
  );
  expect(screen.queryByRole("button", { name: "Resize" })).toBeNull();
  expect(document.querySelector("div.lg-sheet-handle")).toBeTruthy();
  vi.restoreAllMocks();
});

test("asks to close once, however often it's pressed or keyed on its way out", async () => {
  const onOpenChange = vi.fn();
  render(
    <Sheet aria-label="Share" defaultOpen onOpenChange={onOpenChange}>
      Photos
    </Sheet>,
  );
  await settle();
  act(() => void dialog().dispatchEvent(new Event("cancel", { cancelable: true })));
  act(() => void dialog().dispatchEvent(new Event("cancel", { cancelable: true })));
  fireEvent.click(document.querySelector(".lg-sheet-scrim")!);
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test("caught on its way out, it's asked back in and stays where it's let go", async () => {
  const onOpenChange = vi.fn();
  render(
    <Sheet aria-label="Share" defaultOpen onOpenChange={onOpenChange}>
      Photos
    </Sheet>,
  );
  await settle();
  fireEvent.click(document.querySelector(".lg-sheet-scrim")!);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  await act(() => vi.advanceTimersByTimeAsync(50));

  fireEvent.pointerDown(panel(), { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 90 });
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  await act(() => vi.advanceTimersByTimeAsync(300));
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 90 });
  await settle();
  expect(dialog().open).toBe(true);
  expect(panel().style.transform).toBe("translateY(0px)");
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

test("full width, its panel says so, and otherwise doesn't", async () => {
  const { rerender } = render(
    <Sheet aria-label="Share" open>
      Photos
    </Sheet>,
  );
  await settle();
  expect(panel().hasAttribute("data-full-width")).toBe(false);
  rerender(
    <Sheet aria-label="Share" open fullWidth>
      Photos
    </Sheet>,
  );
  expect(panel().hasAttribute("data-full-width")).toBe(true);
});

test("with fadeFromIndex the page behind stays clear below that snap point, and is dimmed at it", async () => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(192);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
  const scrim = () => document.querySelector<HTMLElement>(".lg-sheet-scrim")!;
  render(
    <Sheet aria-label="Places" open snapPoints={["200px", "400px", "600px"]} fadeFromIndex={2}>
      Places
    </Sheet>,
  );
  await settle();
  expect(panel().style.transform).toBe("translateY(400px)");
  expect(scrim().style.opacity).toBe("0");

  await drag(-10, 6);
  await settle();
  expect(panel().style.transform).toBe("translateY(200px)");
  expect(scrim().style.opacity).toBe("0");

  await drag(-10, 6);
  await settle();
  expect(panel().style.transform).toBe("translateY(0px)");
  expect(scrim().style.opacity).toBe("1");
  vi.restoreAllMocks();
});

test("as it opens, the focus isn't given to its grabber, which takes it after", async () => {
  let passedOver: boolean | undefined;
  const shown = vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) {
    passedOver = this.querySelector<HTMLButtonElement>("button.lg-sheet-handle")?.disabled;
    this.setAttribute("open", "");
  });
  render(
    <Sheet aria-label="Places" open snapPoints={["200px", "600px"]}>
      Places
    </Sheet>,
  );
  await settle();
  expect(shown).toHaveBeenCalled();
  expect(passedOver).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Resize" }).disabled).toBe(false);
  shown.mockRestore();
});

test("a panel that hangs below the window's edge rests by what of it can be seen", async () => {
  // A window 800 tall; the panel's box runs 96 past its bottom edge.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(696);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(200);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
  render(
    <Sheet aria-label="Places" open snapPoints={["200px", "600px"]}>
      Places
    </Sheet>,
  );
  await settle();
  expect(panel().style.height).toBe("696px");
  expect(panel().style.transform).toBe("translateY(400px)");
  vi.restoreAllMocks();
});

test("an image or a link under the pointer isn't picked up to drag off the page while the sheet is", async () => {
  render(
    <Sheet aria-label="Share" defaultOpen>
      <img alt="" />
    </Sheet>,
  );
  await settle();
  const image = panel().querySelector("img")!;

  // Not pressed: the browser's own drag is left alone.
  expect(fireEvent.dragStart(image)).toBe(true);

  fireEvent.pointerDown(image, { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  expect(fireEvent.dragStart(image)).toBe(false);
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 100 });
  expect(fireEvent.dragStart(image)).toBe(true);
});

test("text a mouse began selecting is let go of once the press is a drag", async () => {
  render(
    <Sheet aria-label="Share" defaultOpen>
      <p>Photos</p>
    </Sheet>,
  );
  await settle();
  const text = screen.getByText("Photos");
  getSelection()!.selectAllChildren(text);
  expect(getSelection()!.rangeCount).toBe(1);

  fireEvent.pointerDown(text, { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 102 });
  expect(getSelection()!.rangeCount).toBe(1);
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 120 });
  expect(getSelection()!.rangeCount).toBe(0);
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 120 });
});
