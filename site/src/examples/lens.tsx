import { Glass } from "glisse";
import { useEffect, useRef, useState, type CSSProperties } from "react";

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

/** A lens: `Glass` set to bend all the way to its middle. Each of these is one of its custom properties. */
export default function Example({ size = 150, depth = 0.55, bend = 1.7, dispersion = 1.4, zoom = 1.29, blur = 0 }) {
  const [held, setHeld] = useState(false);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const grab = useRef({ x: 0, y: 0 });
  const lift = useLift(held);
  return (
    <Glass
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
        setAt({ x: event.clientX - grab.current.x, y: event.clientY - grab.current.y });
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 40 : 10;
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!move) return;
        event.preventDefault();
        setAt((now) => ({ x: now.x + move[0]!, y: now.y + move[1]! }));
      }}
    />
  );
}
