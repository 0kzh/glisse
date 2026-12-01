import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Dialog } from "../src";

beforeEach(() => void vi.useFakeTimers());
// The springs share a frame: one left in flight would hold up the next test's.
afterEach(async () => {
  // Taken down on this clock too: a spring that starts as a control goes would wait on the real one.
  cleanup();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  vi.useRealTimers();
});

const settle = () => act(() => vi.advanceTimersByTimeAsync(2000));
const dialog = () => document.querySelector<HTMLDialogElement>("dialog.lg-dialog")!;

test("closed, it holds nothing; open, it's a modal dialog named and described by what it says", async () => {
  const { rerender } = render(<Dialog title="Delete?" description="You can't undo this." actions={<button>Delete</button>} />);
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Delete?")).toBeNull();

  rerender(<Dialog open title="Delete?" description="You can't undo this." actions={<button>Delete</button>} />);
  expect(dialog().open).toBe(true);
  expect(screen.getByRole("dialog", { name: "Delete?", description: "You can't undo this." })).toBe(dialog());
  expect(screen.getByRole("button", { name: "Delete" }).parentElement!.className).toBe("lg-dialog-actions");
  expect(document.documentElement.style.overflow).toBe("hidden");

  rerender(<Dialog open={false} title="Delete?" />);
  await settle();
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Delete?")).toBeNull();
  expect(document.documentElement.style.overflow).toBe("");
});

test("Escape and a press outside ask it to close; one that isn't dismissible is an alert that neither closes", () => {
  const onOpenChange = vi.fn();
  const { rerender } = render(<Dialog open onOpenChange={onOpenChange} title="Delete?" />);
  const escape = new Event("cancel", { cancelable: true });
  act(() => void dialog().dispatchEvent(escape));
  expect(escape.defaultPrevented).toBe(true);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  fireEvent.click(document.querySelector(".lg-dialog-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);

  rerender(<Dialog open onOpenChange={onOpenChange} title="Delete?" dismissible={false} />);
  expect(screen.getByRole("alertdialog", { name: "Delete?" })).toBe(dialog());
  act(() => void dialog().dispatchEvent(new Event("cancel", { cancelable: true })));
  fireEvent.click(document.querySelector(".lg-dialog-scrim")!);
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

test("uncontrolled, it closes itself and leaves once it has shrunk away", async () => {
  render(<Dialog defaultOpen title="Saved" />);
  await settle();
  fireEvent.click(document.querySelector(".lg-dialog-scrim")!);
  expect(screen.getByText("Saved")).toBeTruthy();
  await settle();
  expect(dialog().open).toBe(false);
  expect(screen.queryByText("Saved")).toBeNull();
});

test("its first opening is drawn ahead on an empty card that can't be seen or reached", async () => {
  render(<Dialog title="Delete?" actions={<button>Delete</button>} />);
  let drawn = 0;
  for (let i = 0; i < 60; i++) {
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(screen.queryByText("Delete?")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(dialog().open).toBe(false);
    if (!document.querySelector(".lg-dialog-card")) continue;
    drawn++;
    expect(dialog().hasAttribute("data-ahead")).toBe(true);
    expect(dialog().inert).toBe(true);
  }
  expect(drawn).toBeGreaterThan(0);
  expect(document.querySelector(".lg-dialog-card")).toBeNull();
  expect(dialog().hasAttribute("data-ahead")).toBe(false);
  expect(dialog().inert).toBe(false);
});
