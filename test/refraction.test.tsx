import { render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { Button } from "../src";

afterEach(() => {
  vi.restoreAllMocks();
});

const browse = (userAgent: string) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  return vi.spyOn(ResizeObserver.prototype, "observe");
};

test("refracts in Chromium with no setup", () => {
  const observe = browse("Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36");
  render(<Button>Continue</Button>);
  // Its size is watched three times over: to fit its glass, to let go of
  // content it grows past, and to rehearse its press once it's laid out.
  expect(observe).toHaveBeenCalledTimes(3);
});

test("fits the lit rim in other browsers too", () => {
  const observe = browse("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15");
  render(<Button>Continue</Button>);
  // Its size is watched three times over: to fit its glass, to let go of
  // content it grows past, and to rehearse its press once it's laid out.
  expect(observe).toHaveBeenCalledTimes(3);
});

test("takes the colours easing in glass to their ends for a new theme, and leaves what's on the move", async () => {
  browse("Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36");
  const { container } = render(
    <Button>
      <svg>
        <path />
      </svg>
    </Button>,
  );
  const button = container.querySelector("button")!;
  const easing = (transitionProperty: string, target: Element = button) => ({
    transitionProperty,
    effect: { target },
    finish: vi.fn(),
  });
  const fill = easing("background-color");
  const glyph = easing("stroke", container.querySelector("path")!);
  const moving = easing("transform");
  const theirs = easing("color", document.body);
  Object.assign(document, { getAnimations: () => [fill, glyph, moving, theirs, { effect: { target: button } }] });

  document.documentElement.dataset.theme = "dark";
  await Promise.resolve();
  expect(fill.finish).toHaveBeenCalledTimes(1);
  expect(glyph.finish).toHaveBeenCalledTimes(1);
  expect(moving.finish).not.toHaveBeenCalled();
  expect(theirs.finish).not.toHaveBeenCalled();
  delete document.documentElement.dataset.theme;
  delete (document as { getAnimations?: unknown }).getAnimations;
});
