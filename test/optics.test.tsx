import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { Glass } from "../src";
import { bevel, drawsGlass, drawsWhole, placed } from "../src/internal/optics";
import { GLASS } from "../src/internal/refraction";

function picture(box: [number, number, number, number], laid: [number, number], style: Partial<CSSStyleDeclaration>) {
  const media = document.createElement("img");
  vi.spyOn(media, "getBoundingClientRect").mockReturnValue(new DOMRect(...box));
  Object.defineProperty(media, "offsetWidth", { value: laid[0] });
  Object.defineProperty(media, "offsetHeight", { value: laid[1] });
  return [media, { objectFit: "fill", objectPosition: "50% 50%", ...style } as CSSStyleDeclaration] as const;
}

test("a picture that fills its box lies where its box does", () => {
  const [media, style] = picture([10, 20, 400, 300], [400, 300], {});
  const at = placed(media, [1000, 500], style);
  expect([at.x, at.y, at.width, at.height]).toEqual([10, 20, 400, 300]);
});

test("a picture that covers its box overflows it, centred", () => {
  const [media, style] = picture([0, 0, 400, 400], [400, 400], { objectFit: "cover" });
  const at = placed(media, [1000, 500], style);
  expect([at.x, at.y, at.width, at.height]).toEqual([-200, 0, 800, 400]);
});

test("a contained picture is placed by its object position", () => {
  const [media, style] = picture([0, 0, 400, 400], [400, 400], { objectFit: "contain", objectPosition: "0% 100%" });
  const at = placed(media, [1000, 500], style);
  expect([at.x, at.y, at.width, at.height]).toEqual([0, 200, 400, 200]);
});

test("a scaled picture's own size and offsets scale with it", () => {
  const [media, style] = picture([0, 0, 800, 800], [400, 400], { objectFit: "none", objectPosition: "10px 20px" });
  const at = placed(media, [100, 50], style);
  expect([at.x, at.y, at.width, at.height]).toEqual([20, 40, 200, 100]);
});

test("the bevel is the glass's own unless --lg-glass-depth sets it", () => {
  const style = (depth: string) => ({ getPropertyValue: (name: string) => (name === "--lg-glass-depth" ? depth : "") }) as CSSStyleDeclaration;
  const shape = { width: 200, height: 100, radius: 50 };
  expect(bevel(style(""), shape, GLASS)).toBe(30);
  expect(bevel(style("1"), shape, GLASS)).toBe(50);
  expect(bevel(style("0.5"), shape, GLASS)).toBe(25);
  expect(bevel(style("7"), shape, GLASS)).toBe(50);
});

test("without WebGL 2 nothing is drawn, and glass over a picture keeps to the older ways", () => {
  expect(drawsGlass()).toBe(false);
  const { container } = render(
    <div>
      <img data-glisse-backdrop="" alt="" />
      <Glass />
    </div>,
  );
  expect(drawsWhole(container.querySelector("img")!)).toBe(false);
  expect(container.querySelector(".lg-drawn")).toBeNull();
});
