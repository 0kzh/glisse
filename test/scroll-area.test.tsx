import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import { ScrollArea } from "../src";

test("holds a view that scrolls, with its edge and a scroller of its own beside it", () => {
  const view = createRef<HTMLDivElement>();
  const { container } = render(
    <ScrollArea ref={view} bar={52} className="pane" style={{ height: 300 }} aria-label="Notes" tabIndex={0}>
      <p>Text</p>
    </ScrollArea>,
  );
  const area = container.firstElementChild as HTMLElement;
  // The area is sized; the view is what scrolls, and what a ref and the other props are of.
  expect(area.className).toBe("lg-scroll lg-scroll-area pane");
  expect(area.style.height).toBe("300px");
  expect(area.style.getPropertyValue("--lg-edge-top-size")).toBe("52px");
  expect(area.dataset.bar).toBe("");
  expect(view.current).toBe(area.firstElementChild);
  expect(view.current!.className).toBe("lg-scroll-view");
  expect(view.current!.getAttribute("aria-label")).toBe("Notes");
  expect(view.current!.tabIndex).toBe(0);
  expect(view.current!.textContent).toBe("Text");
  expect([...area.children].map((child) => child.className)).toEqual(["lg-scroll-view", "lg-scroll-edge", "lg-scroller"]);
  expect(area.querySelector(".lg-scroll-edge")!.hasAttribute("data-bar")).toBe(true);

  // The line at the bar's foot comes once anything is under it.
  expect(area.dataset.under).toBeUndefined();
  view.current!.scrollTop = 40;
  fireEvent.scroll(view.current!);
  expect(area.dataset.under).toBe("");
});

test("a bar's depth can be any length, and with no bar there's the soft edge alone", () => {
  const { container, rerender } = render(<ScrollArea bar="calc(44px + 1rem)">Text</ScrollArea>);
  const area = container.firstElementChild as HTMLElement;
  expect(area.style.getPropertyValue("--lg-edge-top-size")).toBe("calc(44px + 1rem)");
  rerender(<ScrollArea>Text</ScrollArea>);
  expect(area.style.getPropertyValue("--lg-edge-top-size")).toBe("");
  expect(area.dataset.bar).toBeUndefined();
  expect(area.querySelector(".lg-scroll-edge")!.hasAttribute("data-bar")).toBe(false);
});

test("with a foot it softens under what lies over its bottom too, as deep as it's told", () => {
  const { container, rerender } = render(
    <ScrollArea bar={52} foot={40}>
      Text
    </ScrollArea>,
  );
  const area = container.firstElementChild as HTMLElement;
  expect(area.dataset.foot).toBe("");
  expect(area.style.getPropertyValue("--lg-edge-bottom-size")).toBe("40px");
  expect([...area.children].map((child) => child.className)).toEqual(["lg-scroll-view", "lg-scroll-edge", "lg-scroll-edge", "lg-scroller"]);
  expect(area.children[2]!.hasAttribute("data-foot")).toBe(true);
  rerender(<ScrollArea bar={52} foot="var(--foot)">Text</ScrollArea>);
  expect(area.style.getPropertyValue("--lg-edge-bottom-size")).toBe("var(--foot)");
  // With none there's nothing at its bottom.
  rerender(<ScrollArea bar={52}>Text</ScrollArea>);
  expect(area.dataset.foot).toBeUndefined();
  expect(area.style.getPropertyValue("--lg-edge-bottom-size")).toBe("");
  expect(area.querySelectorAll(".lg-scroll-edge").length).toBe(1);
});
