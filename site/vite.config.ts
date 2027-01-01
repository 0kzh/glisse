import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Features } from "lightningcss";
import { defineConfig } from "vite";
import vibegarden from "vibegarden/vite";

const library = fileURLToPath(new URL("../src/index.ts", import.meta.url));

// The site runs against the library's source, so a change to the glass shows here at once.
export default defineConfig({
  // The version of the library the site is built from, shown by its name until npm says what the latest is.
  define: { __GLISSE_VERSION__: JSON.stringify(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version) },
  plugins: [
    react(),
    {
      // The library adds its styles once, as it's first imported, so an edit to them would
      // otherwise need a reload to show. In dev, the edited styles go straight into their tag.
      name: "styles-hot",
      apply: "serve",
      transform(code, id) {
        if (id !== library) return;
        return `${code}
import.meta.hot?.accept("./styles.css?inline", (styles) => {
  const tag = document.getElementById("glisse-styles");
  if (tag && styles) tag.textContent = styles.default;
});
`;
      },
    },
    {
      // The library adds its styles as it's imported. A build that has shaken that out as unused shows bare controls.
      name: "styles-kept",
      apply: "build",
      generateBundle(_, bundle) {
        const kept = Object.values(bundle).some((file) => file.type === "chunk" && file.code.includes(".lg-glass"));
        if (!kept) this.error("The library's styles are missing from the build.");
      },
    },
    vibegarden(),
  ],
  resolve: {
    alias: { glisse: library },
    dedupe: ["react", "react-dom"],
  },
  // As the library's own build does (see tsdown.config.ts): :dir() rewritten as a list of
  // languages isn't matched by a page set right-to-left by its dir attribute alone.
  css: { lightningcss: { exclude: Features.DirSelector } },
  server: { port: 5199, host: true, fs: { allow: [".."] } },
  preview: { port: 5199 },
});
