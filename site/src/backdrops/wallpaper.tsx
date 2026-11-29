import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import ipad from "./ipad.webp";
import ipadThumb from "./ipad-thumb.webp?inline";
import sky from "./sky.webp";
import skyThumb from "./sky-thumb.webp?inline";
import sonoma from "./sonoma.webp";
import sonomaThumb from "./sonoma-thumb.webp?inline";
import ventura from "./ventura.webp";
import venturaThumb from "./ventura-thumb.webp?inline";

interface Entry {
  title: string;
  src: string;
  /** A small copy, for the picker. */
  thumb: string;
  /** Its average colour, shown until it has loaded. */
  tone: string;
}

/** The site's backdrops: Apple's dark desktop pictures, cut to 16:10. */
export const WALLPAPERS = {
  ventura: { title: "Ventura", src: ventura, thumb: venturaThumb, tone: "#ab3714" },
  sonoma: { title: "Sonoma", src: sonoma, thumb: sonomaThumb, tone: "#3f746b" },
  ipad: { title: "iPadOS 26", src: ipad, thumb: ipadThumb, tone: "#136788" },
  sky: { title: "Sky", src: sky, thumb: skyThumb, tone: "#376275" },
} as const satisfies Record<string, Entry>;

export type WallpaperName = keyof typeof WALLPAPERS;

interface Props {
  name: WallpaperName;
  className?: string;
  style?: CSSProperties;
  "data-glisse-backdrop"?: string;
}

// Pictures that can be painted in the frame they're asked for, held so the browser keeps them so.
const ready = new Map<string, HTMLImageElement>();

/** Fetches a picture and has it ready to paint. Settles either way; ask `isReady` whether it is. */
export function loadWallpaper(name: WallpaperName): Promise<void> {
  const { src } = WALLPAPERS[name];
  if (ready.has(src)) return Promise.resolve();
  const picture = new Image();
  picture.decoding = "sync";
  picture.src = src;
  const keep = () => {
    if (picture.naturalWidth) ready.set(src, picture);
  };
  return picture.decode().then(keep, keep);
}

/** Fetches them all: for a page to open with its pictures in place, and to change from one to another with no gap. */
export function loadWallpapers(): Promise<void> {
  return Promise.all((Object.keys(WALLPAPERS) as WallpaperName[]).map(loadWallpaper)).then(() => {});
}

/**
 * A picture, painted with the page when it's ready by then. One that isn't
 * fades in over its average colour, rather than cutting in.
 */
export function Wallpaper({ name, style, className, ...props }: Props) {
  const { src, tone }: Entry = WALLPAPERS[name];
  const [late] = useState(() => !ready.has(src));
  const [loaded, setLoaded] = useState(!late);
  const picture = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    if (picture.current?.complete) setLoaded(true);
  }, []);

  if (!late) return <img alt="" draggable={false} decoding="sync" className={className} {...props} src={src} style={style} />;
  return (
    <>
      <div className={className} style={{ ...style, backgroundColor: tone }} />
      <img
        ref={picture}
        alt=""
        draggable={false}
        decoding="sync"
        className={className}
        {...props}
        src={src}
        onLoad={() => setLoaded(true)}
        style={{ ...style, opacity: loaded ? 1 : 0, transition: "opacity 240ms ease" }}
      />
    </>
  );
}
