import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./site.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { loadWallpapers } from "./backdrops/wallpaper";

const open = () =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// The page opens with its backdrops in place: it waits for them, already on
// their way since index.html, but not long.
Promise.race([loadWallpapers(), new Promise((resolve) => setTimeout(resolve, 1000))]).then(open, open);
