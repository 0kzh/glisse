import { Glass } from "glisse";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/** How far the lens is lifted, from 0 at rest to 1 held, eased frame by frame. */
function useLift(held: boolean) {
  const [lift, setLift] = useState(0);
  const now = useRef(0);
  useEffect(() => {
    const to = held ? 1 : 0;
    let frame = requestAnimationFrame(function step() {
      now.current = Math.abs(to - now.current) < 0.01 ? to : now.current + (to - now.current) * 0.18;
      setLift(now.current);
      if (now.current !== to) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [held]);
  return lift;
}

type Place = { x: number; y: number };

/**
 * Where the lens may go, on its way from `now` to `to`: no further than the edge of what it's laid out in, the picture
 * here. Glass that reaches past what's behind it has something else behind the rest of it, so it stops bending the
 * picture and is drawn as plain glass: over the edge, the lens changed.
 */
function kept(lens: HTMLElement, to: Place, now: Place): Place {
  const stage = lens.offsetParent;
  if (!stage) return to;
  const [box, room] = [lens.getBoundingClientRect(), stage.getBoundingClientRect()];
  // Held, it grows a little: room is left for that.
  const spare = 2 + 0.04 * lens.offsetWidth;
  const within = (by: number, least: number, most: number) => Math.min(Math.max(by, Math.min(least, most)), Math.max(least, most));
  return {
    x: now.x + within(to.x - now.x, room.left + spare - box.left, room.right - spare - box.right),
    y: now.y + within(to.y - now.y, room.top + spare - box.top, room.bottom - spare - box.bottom),
  };
}

/** A lens: `Glass` set to bend all the way to its middle. Each of these is one of its custom properties. */
export default function Example({ size = 150, depth = 0.55, bend = 1.7, dispersion = 1.4, zoom = 1.29, blur = 0 }) {
  const [held, setHeld] = useState(false);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const grab = useRef({ x: 0, y: 0 });
  const lens = useRef<HTMLDivElement>(null);
  const lift = useLift(held);
  // Made larger at the picture's edge, it moves back onto the picture.
  useLayoutEffect(() => setAt((now) => (lens.current ? kept(lens.current, now, now) : now)), [size]);
  return (
    <Glass
      ref={lens}
      className="lens"
      role="img"
      tabIndex={0}
      aria-label="Lens. Move it with the arrow keys."
      style={
        {
          width: size,
          height: size,
          borderRadius: "50%",
          cursor: held ? "grabbing" : "grab",
          touchAction: "none",
          translate: `${at.x}px ${at.y}px`,
          scale: held ? 1.06 : 1,
          transition: "scale 0.45s cubic-bezier(0.3, 1.4, 0.5, 1)",
          // A dome: it bends all the way to its middle, hardly frosts, and magnifies more while held.
          "--lg-glass-depth": depth,
          "--lg-glass-bend": bend,
          "--lg-glass-dispersion": dispersion,
          "--lg-glass-zoom": zoom + 0.16 * lift,
          "--lg-blur": `${blur}px`,
          "--lg-filter": "saturate(1)",
          "--lg-glass": "rgb(255 255 255 / 0.03)",
          "--lg-rim-shine": held ? 1 : 0.8,
        } as CSSProperties
      }
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        grab.current = { x: event.clientX - at.x, y: event.clientY - at.y };
        setHeld(true);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const to = { x: event.clientX - grab.current.x, y: event.clientY - grab.current.y };
        const lens = event.currentTarget;
        setAt((now) => kept(lens, to, now));
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 40 : 10;
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!move) return;
        event.preventDefault();
        const lens = event.currentTarget;
        setAt((now) => kept(lens, { x: now.x + move[0]!, y: now.y + move[1]! }, now));
      }}
    />
  );
}
