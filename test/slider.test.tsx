import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { Slider } from "../src";

test("reports changes from the native range input", () => {
  const onValueChange = vi.fn();
  render(<Slider aria-label="Volume" defaultValue={20} onValueChange={onValueChange} />);
  const input = screen.getByRole("slider", { name: "Volume" }) as HTMLInputElement;
  expect(input.value).toBe("20");

  fireEvent.change(input, { target: { value: "75" } });
  expect(onValueChange).toHaveBeenLastCalledWith(75);
  expect(input.value).toBe("75");
});

test("exposes progress for the thumb and fill", () => {
  const { container } = render(<Slider aria-label="Volume" value={30} min={20} max={70} />);
  const root = container.firstElementChild as HTMLElement;
  expect(root.style.getPropertyValue("--lg-progress")).toBe("0.2");
});

test("passes range attributes through", () => {
  render(<Slider aria-label="Volume" min={0} max={10} step={2} disabled />);
  const input = screen.getByRole("slider") as HTMLInputElement;
  expect([input.min, input.max, input.step, input.disabled]).toEqual(["0", "10", "2", true]);
});

test("keeps a touch on the thumb from scrolling the page", () => {
  const css = document.querySelector("style#glisse-styles")!.textContent!;
  expect(css).toMatch(/\.lg-slider input::-webkit-slider-thumb\s*\{[^}]*touch-action:\s*none/);
});

test("places the thumb from the right in a right-to-left page, where the input and the fill run from the right", () => {
  const css = document.querySelector("style#glisse-styles")!.textContent!;
  const thumb = /\.lg-slider:dir\(rtl\) \.lg-slider-thumb\s*\{([^}]*)\}/.exec(css)![1];
  expect(thumb).toMatch(/left:\s*auto/);
  expect(thumb).toMatch(/right:\s*calc\(\(100% - 36px\) \* var\(--lg-progress\) - 12px\)/);
  // Without :dir(), the dir attribute stands in for it.
  expect(css).toMatch(/@supports not selector\(:dir\(rtl\)\)\s*\{\s*\.lg-slider:is\(\[dir="rtl"\], \[dir="rtl"\] \*\) \.lg-slider-thumb/);
});

test("its first lift is drawn ahead on a copy, out of sight and out of reach, and the slider is left alone", async () => {
  vi.useFakeTimers();
  const { container } = render(
    <form>
      <Slider id="volume" name="volume" aria-label="Volume" defaultValue={40} />
    </form>,
  );
  const root = container.querySelector<HTMLElement>(".lg-slider")!;
  const before = root.outerHTML;

  await act(() => vi.advanceTimersByTimeAsync(60));
  const copy = root.lastElementChild as HTMLElement;
  expect(copy.className).toBe(root.className);
  expect(copy.inert).toBe(true);
  expect(copy.getAttribute("aria-hidden")).toBe("true");
  expect(copy.querySelector("[id], [name], [role]")).toBeNull();
  expect(copy.style.position).toBe("absolute");
  expect(copy.style.opacity).toBe("0.01");
  expect(screen.getAllByRole("slider")).toHaveLength(1);
  expect([...new FormData(container.querySelector("form")!).keys()]).toEqual(["volume"]);

  await act(() => vi.advanceTimersToNextTimerAsync());
  await act(() => vi.advanceTimersToNextTimerAsync());
  expect(parseFloat(copy.style.getPropertyValue("--lg-lift"))).toBeGreaterThan(0);

  await act(() => vi.runAllTimersAsync());
  expect(copy.isConnected).toBe(false);
  expect(root.outerHTML).toBe(before);
  vi.useRealTimers();
});

test("no copy is made of a disabled slider", async () => {
  vi.useFakeTimers();
  render(<Slider aria-label="Volume" disabled />);
  await act(() => vi.runAllTimersAsync());
  expect(document.querySelectorAll(".lg-slider")).toHaveLength(1);
  vi.useRealTimers();
});
