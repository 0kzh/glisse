import { Slider } from "glisse";
import { useState, type ComponentType, type ReactNode } from "react";

import Captioned from "../examples/backdrop";
import Corners from "../examples/corners";
import Lens from "../examples/lens";
import { Code } from "../ui/code";
import { Page, Props, type Prop } from "../ui/page";
import { WALLPAPERS, type WallpaperName } from "../backdrops/wallpaper";
import { Link } from "../router";
import { Preview, type Scene } from "../ui/preview";

const modules = import.meta.glob<{ default: ComponentType }>("../examples/*.tsx", { eager: true });
const sources = import.meta.glob<string>("../examples/*.tsx", { eager: true, query: "?raw", import: "default" });

function Example({ name, scene, without, height, bleed }: { name: string; scene?: Scene; without?: WallpaperName[]; height?: number; bleed?: boolean }) {
  const Demo = modules[`../examples/${name}.tsx`]!.default;
  return (
    <Preview code={sources[`../examples/${name}.tsx`]!} scene={scene} without={without} height={height} bleed={bleed}>
      <Demo />
    </Preview>
  );
}

const NATIVE = (element: string): Prop => ({
  name: "...props",
  type: element,
  description: "Everything else is passed to the element, including className, style and ref.",
});

// What the first page's lens is made of, each set by a slider: its size, and five of Glass's custom properties (see Theming).
const LENS = [
  { name: "size", label: "Size", min: 80, max: 240, step: 2, from: 150, places: 0 },
  { name: "depth", label: "Depth", min: 0.05, max: 1, step: 0.01, from: 0.55, places: 2 },
  { name: "bend", label: "Bend", min: -1, max: 3, step: 0.05, from: 1.7, places: 2 },
  { name: "dispersion", label: "Dispersion", min: 0, max: 3, step: 0.05, from: 1.4, places: 2 },
  { name: "zoom", label: "Zoom", min: 1, max: 2, step: 0.01, from: 1.29, places: 2 },
  { name: "blur", label: "Frost", min: 0, max: 12, step: 0.5, from: 0, places: 1 },
] as const;
type LensSettings = Record<(typeof LENS)[number]["name"], number>;

/** A lens to drag about over a picture, under the sliders that set what it's made of. */
function LensDemo({ height = 420 }: { height?: number }) {
  const [lens, setLens] = useState(() => Object.fromEntries(LENS.map((setting) => [setting.name, setting.from])) as LensSettings);
  return (
    <>
      <div className="lens-settings" role="group" aria-label="Lens">
        {LENS.map(({ name, label, min, max, step, places }) => (
          <div key={name}>
            <span>
              {label}
              <output>{lens[name].toFixed(places)}</output>
            </span>
            <Slider aria-label={label} min={min} max={max} step={step} value={lens[name]} onValueChange={(value) => setLens((now) => ({ ...now, [name]: value }))} />
          </div>
        ))}
      </div>
      <Preview code={sources["../examples/lens.tsx"]!} scene="sky" height={height}>
        <Lens {...lens} />
      </Preview>
    </>
  );
}

/** Glass, a button and a segmented control, their corners shaped by the slider over them: round at 0, a squircle's at 1. */
function CornersDemo() {
  const [squircle, setSquircle] = useState(1);
  // What the slider sets, as CSS has it: a round corner is superellipse(1), and a squircle's superellipse(2).
  const shape = squircle <= 0 ? "round" : squircle >= 1 ? "squircle" : `superellipse(${(1 + squircle).toFixed(2)})`;
  return (
    <>
      <div className="lens-settings" role="group" aria-label="Corners">
        <div>
          <span>
            Squircle
            <output>{shape}</output>
          </span>
          <Slider aria-label="Squircle" min={0} max={1} step={0.05} value={squircle} onValueChange={setSquircle} />
        </div>
      </div>
      <Preview code={sources["../examples/corners.tsx"]!} scene="sky" height={400}>
        <Corners shape={shape} />
      </Preview>
    </>
  );
}

function Introduction() {
  return (
    <Page
      title="Introduction"
      lead="Glisse is Apple's Liquid Glass for the web: React components whose glass bends, frosts and lights what's behind it, in Chrome and Safari."
    >
      <Example name="tab-bar" scene="ventura" without={["sonoma", "ipad", "sky"]} height={300} />
      <LensDemo />
    </Page>
  );
}

function Installation() {
  return (
    <Page title="Installation" lead="Install the package and use the components. Their styles come with them.">
      <Code plain>npm install glisse</Code>
      <Code>{`import { Button, Switch } from "glisse";

export function Settings() {
  return (
    <div>
      <Switch aria-label="Wi-Fi" defaultChecked />
      <Button variant="filled">Continue</Button>
    </div>
  );
}`}</Code>
      <p>Requires React 18 or later. Works with any bundler and with server rendering.</p>
      <h2>Dark mode</h2>
      <p>
        Glass follows the system's appearance. To set it yourself, put <code>data-theme="light"</code> or{" "}
        <code>data-theme="dark"</code> on any ancestor.
      </p>
      <Code>{`<html data-theme="dark">`}</Code>
      <h2>Agent skill</h2>
      <p>
        Teach your coding agent to build with Glisse, or to turn the interface you have into Liquid Glass. See{" "}
        <Link href="/docs/skill">Agent skill</Link>.
      </p>
      <Code plain>npx skills add 0kzh/glisse</Code>
    </Page>
  );
}

function Skill() {
  return (
    <Page title="Agent skill" lead="Teach your coding agent to build with Glisse, or to turn the interface you already have into Liquid Glass.">
      <Code plain>npx skills add 0kzh/glisse</Code>
      <p>
        It adds a skill named <code>glisse</code> to your project, for Claude Code, Cursor, Codex and other agents that read skills. The agent
        uses it whenever the work involves Glisse; call it by name to be sure.
      </p>
      <h2>Convert an existing app</h2>
      <p>In a project that already has an interface, built with shadcn/ui, Radix, MUI or components of your own, ask for it to be converted:</p>
      <Code plain>/glisse make my app liquid glass</Code>
      <ul>
        <li>It installs Glisse and finds the controls you have: buttons, fields, selects, switches, tabs, dialogs, sheets, sidebars.</li>
        <li>Each is replaced with its Glisse counterpart, keeping its state, its handlers and its labels.</li>
        <li>Glass is given something to be over, a picture or the page's own content, marked so it bends in every browser.</li>
        <li>Styling that Glisse takes the place of is removed; your layout and your logic are left as they are.</li>
      </ul>
      <p>
        Name a part to convert only that: <code>/glisse convert the settings page</code>. Read the diff as you would any other change.
      </p>
      <h2>Build something new</h2>
      <Code plain>/glisse build a settings sheet with a slider and two switches</Code>
      <p>
        The skill knows which component to reach for, how each is composed and controlled, how to theme them with <code>--lg-*</code> properties, and
        the mistakes to avoid.
      </p>
    </Page>
  );
}

/** What glass needs of the page behind it: the Glass page's last section. */
function Backdrops() {
  return (
    <>
      <h2 id="backdrops">Backdrops</h2>
      <p>
        Chrome bends whatever is behind the glass. For Safari and Firefox, add <code>data-glisse-backdrop</code> to the image, video or container
        behind it.
      </p>
      {/* The picture is the example's own, so it's shown over the plain page alone. */}
      <Preview code={sources["../examples/backdrop.tsx"]!} scene="plain" without={["ventura", "sonoma", "ipad", "sky"]} height={320}>
        <div data-theme="dark" style={{ display: "contents" }}>
          <Captioned photo={WALLPAPERS.sky.src} />
        </div>
      </Preview>
      <p>
        Without it, the glass still frosts there but doesn't bend. Images from another site need CORS headers and{" "}
        <code>crossOrigin="anonymous"</code>.
      </p>
    </>
  );
}

const TOKENS: [string, string][] = [
  ["--lg-glass", "The glass's tint."],
  ["--lg-blur", "How far glass frosts its backdrop, in px."],
  ["--lg-glass-bend", "How far the rim bends, as a share of the bevel's width. Below 0 it bends the other way, squeezing the picture at the rim as a magnifying glass does."],
  ["--lg-glass-depth", "Over a picture, the bevel's width as a share of half the glass's shorter side. At 1 the glass is a dome: a lens. Glass only; the controls' lenses are tuned."],
  ["--lg-glass-dispersion", "How far the rim splits colours. 0 turns it off."],
  ["--lg-glass-zoom", "Over a picture, how much the glass magnifies it about its centre. 1 by default. Glass only."],
  ["--lg-rim-shine", "How bright the light on the rim is, from 0 to 1."],
  ["--lg-press-stretch", "Whether a drag stretches and squashes pressed glass: normal, the default, or none."],
  ["--lg-corner-shape", "The shape of every corner: round, the default, or squircle."],
  ["--lg-fill", "The accent colour of filled buttons and sliders."],
  ["--lg-on", "A switch's track when on."],
  ["--lg-off", "A switch's track when off."],
  ["--lg-destructive", "The colour of destructive actions."],
  ["--lg-foreground", "Text and icons on glass."],
];

function Theming() {
  return (
    <Page title="Theming" lead="Every colour and every property of the glass is a CSS custom property. Set them on any ancestor.">
      <Code>{`.toolbar {
  --lg-fill: #ff2d55;
  --lg-glass: rgb(255 255 255 / 0.2);
  --lg-glass-dispersion: 1;
}`}</Code>
      <div className="props">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>What it sets</th>
            </tr>
          </thead>
          <tbody>
            {TOKENS.map(([name, text]) => (
              <tr key={name}>
                <td>
                  <code>{name}</code>
                </td>
                <td>{text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Glass turns opaque under <code>prefers-reduced-transparency</code> and <code>prefers-contrast: more</code>, and its springs
        settle at once under <code>prefers-reduced-motion</code>.
      </p>
      <h2 id="stretch-and-squash">Stretch and squash</h2>
      <p>
        Pressed and dragged, glass stretches along the drag, squashes across it and follows the pointer a little. To turn that off, set{" "}
        <code>--lg-press-stretch</code> to <code>none</code>: on <code>:root</code> for the whole app. The glass still lights up and grows
        under the press.
      </p>
      <Code>{`:root {
  --lg-press-stretch: none;
}`}</Code>
      <p>
        <code>normal</code>, the default, turns it back on for what's inside. It reaches everything that answers a press this way:{" "}
        <code>Button</code>, <code>Toolbar</code>, <code>Stepper</code>, interactive <code>Glass</code> and a menu's card. Press each of
        these, and drag.
      </p>
      <Example name="press" height={240} />
      <h2 id="corners">Corners</h2>
      <p>
        Corners are round. For squircles, set <code>--lg-corner-shape</code> to <code>squircle</code>: on <code>:root</code> for the whole
        app.
      </p>
      <Code>{`:root {
  --lg-corner-shape: squircle;
}`}</Code>
      <CornersDemo />
      <p>
        For one piece of glass, set CSS's{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/corner-shape" target="_blank" rel="noreferrer">
          <code>corner-shape</code>
        </a>{" "}
        on it instead. It works in Chrome and Edge 139 and Safari 27.3. Other browsers keep corners round.
      </p>
      <h2 id="refraction">Refraction</h2>
      <p>
        Glass bends what's behind it. To turn that off, put <code>data-glisse-refraction="off"</code> on any ancestor:{" "}
        <code>&lt;html&gt;</code> for the whole app. The glass keeps its frost, its tint and the light on its rim.
      </p>
      <Code>{`<html data-glisse-refraction="off">`}</Code>
      <p>
        Remove it, or set it to <code>"on"</code>, to turn bending back on. The nearest one above the glass decides, so a part of the page
        can differ from the rest, and it can change at any time. Menus open outside that part: set it on <code>&lt;html&gt;</code> to reach
        them.
      </p>
      <Example name="refraction" scene="sky" height={320} />
      <p>In Chrome, bending is most of what glass costs. A page with a lot of large glass runs smoother without it.</p>
    </Page>
  );
}

interface Doc {
  title: string;
  lead: string;
  usage: string;
  /** `without` names the pictures an example isn't offered over: the ones where over 15% of its text and icons fall under 3:1 against what's behind them. */
  examples: { name: string; title?: string; text?: ReactNode; scene?: Scene; without?: WallpaperName[]; height?: number; bleed?: boolean }[];
  props: Prop[];
  notes?: ReactNode;
}

const COMPONENTS: Record<string, Doc> = {
  glass: {
    title: "Glass",
    lead: "The material itself. Every other component is built on it.",
    usage: `import { Glass } from "glisse";\n\n<Glass style={{ borderRadius: 24, padding: 16 }}>…</Glass>`,
    examples: [
      {
        name: "glass",
        without: ["ventura", "ipad"],
        text: "Regular frosts what's behind it. Clear lets it through, for over pictures and video. With no variant, it's the glass the controls are made of. Press one, and drag.",
      },
      {
        name: "glass-lens",
        scene: "sky",
        title: "As a lens",
        text: "The glass takes its shape from its border radius. A circle is a lens: drag it, and set what it's made of.",
      },
      {
        name: "glass-tint",
        without: ["ipad", "sky"],
        title: "Tint",
        text: "A tint colours the glass and still shows what's behind it.",
      },
    ],
    props: [
      { name: "variant", type: `"regular" | "clear"`, description: "Which of Apple's two glasses it is. Left out, it's the glass every Glisse control is made of." },
      { name: "interactive", type: "boolean", default: "false", description: "Whether it answers a press: lit under the pointer, grown, and flexed after a drag." },
      { name: "tint", type: "string", description: "A colour that tints the glass." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
    notes: <Backdrops />,
  },
  button: {
    title: "Button",
    lead: "A button of glass, or filled with the accent colour for the primary action.",
    usage: `import { Button } from "glisse";\n\n<Button variant="filled">Continue</Button>`,
    examples: [
      { name: "button", scene: "sky", without: ["ipad"] },
      { name: "button-icon", title: "With an icon", text: "An icon alone makes the button a circle.", scene: "sky" },
    ],
    props: [
      { name: "variant", type: `"glass" | "filled"`, default: `"glass"`, description: "Clear glass, or filled with the accent colour." },
      { name: "icon", type: "ReactNode", description: "Shown before the label." },
      { name: "destructive", type: "boolean", default: "false", description: "Marks an action that deletes or can't be undone." },
      { name: "tint", type: "string", description: "Any CSS colour: the label of a glass button, the fill of a filled one." },
      { name: "loading", type: "boolean", default: "false", description: "Busy with what it was pressed for: a Spinner takes its icon's place, and it takes no presses." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      NATIVE("ButtonHTMLAttributes<HTMLButtonElement>"),
    ],
  },
  switch: {
    title: "Switch",
    lead: "A toggle whose thumb lifts into a lens of clear glass while it's held.",
    usage: `import { Switch } from "glisse";\n\n<Switch aria-label="Wi-Fi" defaultChecked />`,
    examples: [{ name: "switch", scene: "sonoma" }],
    props: [
      { name: "checked", type: "boolean", description: "Whether it's on, when controlled." },
      { name: "defaultChecked", type: "boolean", default: "false", description: "Whether it starts on, when uncontrolled." },
      { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called when it's toggled or dragged over." },
      NATIVE("ButtonHTMLAttributes<HTMLButtonElement>"),
    ],
  },
  slider: {
    title: "Slider",
    lead: "A value on a track. Held, the thumb becomes a lens that magnifies the track beneath it.",
    usage: `import { Slider } from "glisse";\n\n<Slider aria-label="Volume" defaultValue={40} />`,
    examples: [{ name: "slider", scene: "ventura" }],
    props: [
      { name: "value", type: "number", description: "The value, when controlled." },
      { name: "defaultValue", type: "number", default: "min", description: "The starting value, when uncontrolled." },
      { name: "onValueChange", type: "(value: number) => void", description: "Called as the value changes." },
      { name: "min", type: "number", default: "0", description: "The least value." },
      { name: "max", type: "number", default: "100", description: "The greatest value." },
      { name: "step", type: "number", default: "1", description: "The size of each step." },
      NATIVE("InputHTMLAttributes<HTMLInputElement>"),
    ],
  },
  "segmented-control": {
    title: "Segmented Control",
    lead: "A choice between a few options, under a thumb that lifts into a lens over the labels.",
    usage: `import { SegmentedControl } from "glisse";\n\n<SegmentedControl items={items} defaultValue="week" />`,
    examples: [{ name: "segmented-control", scene: "plain", without: ["sonoma", "ipad", "sky"] }],
    props: [
      { name: "items", type: "{ value: string; label: ReactNode }[]", description: "The segments, in order." },
      { name: "value", type: "string | null", description: "The selected segment, when controlled." },
      { name: "defaultValue", type: "string | null", description: "The segment selected at first, when uncontrolled." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called when a segment is chosen." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  "tab-bar": {
    title: "Tab Bar",
    lead: "A row of tabs on glass whose selection lifts into a lens while held.",
    usage: `import { TabBar } from "glisse";\n\n<TabBar items={items} defaultValue="home" />`,
    examples: [{ name: "tab-bar", scene: "ventura", without: ["sonoma", "ipad", "sky"] }],
    props: [
      { name: "items", type: "TabBarItem[]", description: "The tabs: a value, a label, and optionally an icon and an href." },
      { name: "value", type: "string | null", description: "The selected tab, when controlled." },
      { name: "defaultValue", type: "string | null", description: "The tab selected at first, when uncontrolled." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called when a tab is chosen." },
      { name: "link", type: "ElementType", default: `"a"`, description: "The component for tabs with an href, such as a router's Link." },
      { name: "elastic", type: "boolean", description: "Let the whole bar follow a drag slightly and give clicks a softer glide." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  menu: {
    title: "Menu",
    lead: "A button that opens a menu of actions, growing out of the button as it does on iOS.",
    usage: `import { Menu } from "glisse";\n\n<Menu aria-label="More" items={[{ label: "Rename" }]} />`,
    examples: [
      { name: "menu", height: 360 },
      {
        name: "menu-icons",
        title: "With icons",
        text: "Give an action an icon to draw it ahead of its label.",
        height: 400,
      },
    ],
    props: [
      { name: "items", type: `(MenuItem | "separator")[]`, description: "The actions: a label, and optionally an icon, onSelect, destructive and disabled." },
      { name: "aria-label", type: "string", description: "Names the trigger and the menu." },
      { name: "icon", type: "ReactNode", description: "The trigger's icon. An ellipsis by default." },
      { name: "align", type: `"start" | "end"`, default: `"end"`, description: "The edge of the trigger the menu lines up with: its end is the right edge, and the left where text runs right to left." },
    ],
  },
  "context-menu": {
    title: "Context Menu",
    lead: "A menu of glass that opens where an area is right-clicked.",
    usage: `import { ContextMenu } from "glisse";\n\n<ContextMenu aria-label="Photo" items={[{ label: "Rename" }]}>\n  <img src="/photo.jpg" alt="" />\n</ContextMenu>`,
    examples: [{ name: "context-menu", scene: "ventura", without: ["ipad", "sky"], height: 360 }],
    props: [
      { name: "items", type: `(MenuItem | "separator")[]`, description: "The actions, as a Menu's: a label, and optionally an icon, onSelect, destructive and disabled." },
      { name: "aria-label", type: "string", description: "Names the menu." },
      { name: "disabled", type: "boolean", default: "false", description: "Leaves the area with the browser's own menu." },
      { name: "onOpenChange", type: "(open: boolean) => void", description: "Called as the menu opens and closes." },
      { name: "children", type: "ReactNode", description: "What the area holds." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  sheet: {
    title: "Sheet",
    lead: "A sheet of glass that slides up from the bottom edge. Drag it between heights, or down to close it.",
    usage: `import { Sheet } from "glisse";\n\n<Sheet aria-label="Share" open={open} onOpenChange={setOpen}>\n  …\n</Sheet>`,
    examples: [
      { name: "sheet", scene: "plain", height: 220 },
      {
        name: "sheet-close",
        title: "Title, close button and action",
        text: "closeButton, title and action put a bar across the sheet's top.",
        scene: "plain",
        height: 220,
      },
      {
        name: "sheet-snap",
        title: "Snap points",
        text: "The heights it rests at: fractions of the window, or lengths in pixels.",
        scene: "plain",
        height: 220,
      },
      {
        name: "sheet-full-width",
        title: "Full width",
        text: "fullWidth spans the bottom edge.",
        scene: "plain",
        height: 220,
      },
    ],
    props: [
      { name: "open", type: "boolean", description: "Whether it's open, when controlled." },
      { name: "defaultOpen", type: "boolean", default: "false", description: "Whether it starts open, when uncontrolled." },
      { name: "onOpenChange", type: "(open: boolean) => void", description: "Called as it asks to open or close." },
      { name: "snapPoints", type: "(number | string)[]", description: "The heights it rests at, least first: its own height, in pixels or as a fraction of the window's. Without any, it's as tall as what it holds." },
      { name: "activeSnapPoint", type: "number | string | null", description: "The snap point it rests at, when controlled." },
      { name: "setActiveSnapPoint", type: "(snapPoint: number | string | null) => void", description: "Called with the snap point a drag leaves it at." },
      { name: "dismissible", type: "boolean", default: "true", description: "Whether a drag down, Escape or a press outside closes it." },
      { name: "fadeFromIndex", type: "number", description: "The snap point, by its place in snapPoints, from which the page behind dims. Below it the page stays clear. Left out, it dims at the tallest; 0 dims it at every height." },
      { name: "handle", type: "boolean", default: "true", description: "Whether it shows a grabber along its top edge." },
      { name: "title", type: "ReactNode", description: "Its name, centred in a bar along its top. It labels the sheet, unless an aria-label does." },
      { name: "closeButton", type: "boolean", default: "false", description: "Whether it has a button to close it: at its top's far corner, or the near one when there's an action." },
      { name: "action", type: "ReactNode", description: "What sits at its top's far corner, such as a Done button." },
      { name: "fullWidth", type: "boolean", default: "false", description: "Whether it spans the window's bottom edge, instead of floating a little in from the edges." },
      NATIVE("HTMLAttributes<HTMLDialogElement>"),
    ],
  },
  dialog: {
    title: "Dialog",
    lead: "A card of glass that asks or says one thing, and holds the page until it's answered.",
    usage: `import { Dialog } from "glisse";\n\n<Dialog open={open} onOpenChange={setOpen} title="Delete “Notes”?" actions={…} />`,
    examples: [{ name: "dialog", scene: "plain", without: ["sonoma", "ipad", "sky"], height: 220 }],
    props: [
      { name: "open", type: "boolean", description: "Whether it's open, when controlled." },
      { name: "defaultOpen", type: "boolean", default: "false", description: "Whether it starts open, when uncontrolled." },
      { name: "onOpenChange", type: "(open: boolean) => void", description: "Called as it asks to open or close." },
      { name: "title", type: "ReactNode", description: "What it asks or says, in a line. Names the dialog." },
      { name: "description", type: "ReactNode", description: "More about it, under the title." },
      { name: "actions", type: "ReactNode", description: "The buttons along its bottom edge." },
      { name: "dismissible", type: "boolean", default: "true", description: "Whether Escape or a press outside closes it. When it isn't, it's an alert dialog." },
      NATIVE("HTMLAttributes<HTMLDialogElement>"),
    ],
  },
  modal: {
    title: "Modal",
    lead: "A panel of glass in the middle of the window: a title bar, a footer, and content that scrolls between them.",
    usage: `import { Modal } from "glisse";

<Modal open={open} onOpenChange={setOpen}>
  <Modal.Header>
    <Modal.Title>New project</Modal.Title>
    <Modal.Close />
  </Modal.Header>
  <Modal.Body>…</Modal.Body>
  <Modal.Footer>
    <Modal.Close>Cancel</Modal.Close>
    <Button variant="filled">Create</Button>
  </Modal.Footer>
</Modal>

// The same, in props
<Modal open={open} onOpenChange={setOpen} title="New project" footer={…}>
  …
</Modal>`,
    examples: [
      { name: "modal", scene: "plain", height: 220 },
      {
        name: "modal-scroll",
        scene: "plain",
        height: 220,
        title: "An action, and more than fits",
        text: "Taller than the window, what it holds scrolls under the bar.",
      },
      {
        name: "modal-compact",
        height: 220,
        title: "Compact",
        text: "size gives every control inside one height: here sm, as in a Mac's panels.",
      },
    ],
    notes: (
      <>
        <h2>Parts</h2>
        <ul>
          <li>
            <code>Modal.Header</code> is the bar: <code>Modal.Title</code> names the modal, <code>Modal.Action</code> sits in the far
            corner.
          </li>
          <li>
            <code>Modal.Close</code> closes it: the cross with nothing in it, a Button with a label.
          </li>
          <li>
            <code>Modal.Body</code> scrolls under the header; <code>Modal.Footer</code> holds the buttons.
          </li>
        </ul>
        <p>
          Each is also exported by name, as <code>ModalHeader</code>. The <code>title</code>, <code>closeButton</code>,{" "}
          <code>action</code> and <code>footer</code> props make the same parts.
        </p>
      </>
    ),
    props: [
      { name: "open", type: "boolean", description: "Whether it's open, when controlled." },
      { name: "defaultOpen", type: "boolean", default: "false", description: "Whether it starts open, when uncontrolled." },
      { name: "onOpenChange", type: "(open: boolean) => void", description: "Called as it asks to open or close." },
      { name: "title", type: "ReactNode", description: "What it's for, in its top bar. Names the modal." },
      { name: "closeButton", type: "boolean", default: "true", description: "A button in its top corner that closes it, even when it isn't dismissible." },
      { name: "action", type: "ReactNode", description: "What sits in its top's far corner, such as a Done button. The close button then takes the near one." },
      { name: "footer", type: "ReactNode", description: "The buttons along its bottom edge." },
      { name: "dismissible", type: "boolean", default: "true", description: "Whether Escape or a press outside closes it." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "The height of every Button, Input, Select, Stepper and Segmented Control inside that sets none: 28, 32 or 40 px." },
      NATIVE("HTMLAttributes<HTMLDialogElement>"),
    ],
  },
  sidebar: {
    title: "Sidebar",
    lead: "A collapsible column of glass beside a window's content, put together from parts.",
    usage: `import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "glisse";

<SidebarProvider>
  <Sidebar aria-label="Mail" defaultValue="inbox">
    <SidebarHeader>
      <SidebarTrigger />
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Mailboxes</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton value="inbox">
                <Tray />
                <span>Inbox</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
  <SidebarInset>…</SidebarInset>
</SidebarProvider>`,
    examples: [
      { name: "sidebar", height: 600, bleed: true },
      {
        name: "sidebar-icon",
        title: "Down to its icons",
        text: (
          <>
            With <code>collapsible="icon"</code> it closes to a rail of its icons, and a row's <code>tooltip</code> names it there. It
            starts closed here.
          </>
        ),
        height: 420,
        bleed: true,
      },
      {
        name: "sidebar-rows",
        title: "Rows that hold more",
        text: (
          <>
            A <code>size="lg"</code> row holds anything, as a conversation in Messages or a city in Weather. The selection takes the
            accent colour from <code>--lg-sidebar-selection</code>, as in Settings.
          </>
        ),
        height: 520,
        bleed: true,
      },
      {
        name: "sidebar-scroll",
        title: "A list that scrolls under the header",
        text: (
          <>
            Wrap <code>SidebarContent</code> in a <code>ScrollArea</code> and give it the header's depth as <code>bar</code>. The
            header then lies over the list, and the rows blur and fade as they pass up behind it, as under a window's toolbar.
          </>
        ),
        height: 420,
        bleed: true,
      },
    ],
    notes: (
      <>
        <h2>Parts</h2>
        <ul>
          <li>
            <code>SidebarProvider</code> holds the sidebar and the content beside it; <code>SidebarInset</code> is that content, and{" "}
            <code>SidebarTrigger</code> shows and hides the sidebar.
          </li>
          <li>
            <code>Sidebar</code> is the glass, with <code>SidebarHeader</code>, <code>SidebarContent</code> and <code>SidebarFooter</code>.
          </li>
          <li>
            <code>SidebarGroup</code> is a section: <code>SidebarGroupLabel</code>, <code>SidebarGroupAction</code> and{" "}
            <code>SidebarGroupContent</code>.
          </li>
          <li>
            <code>SidebarMenu</code> lists rows: <code>SidebarMenuItem</code>, <code>SidebarMenuButton</code>, <code>SidebarMenuBadge</code>,{" "}
            <code>SidebarMenuAction</code>, and <code>SidebarMenuSub</code> for rows under a row.
          </li>
          <li>
            <code>useSidebar()</code> gives <code>state</code>, <code>open</code>, <code>setOpen</code> and <code>toggleSidebar</code>.
          </li>
        </ul>
        <p>
          <code>--lg-sidebar-width</code> (240px), <code>--lg-sidebar-width-icon</code> (50px) and <code>--lg-sidebar-glass</code> set its
          width and colour.
        </p>
      </>
    ),
    props: [
      { name: "SidebarProvider defaultOpen", type: "boolean", default: "true", description: "Whether the sidebar starts open, when uncontrolled." },
      { name: "SidebarProvider open", type: "boolean", description: "Whether the sidebar is open, when controlled." },
      { name: "SidebarProvider onOpenChange", type: "(open: boolean) => void", description: "Called as the sidebar is shown or hidden." },
      { name: "SidebarProvider shortcut", type: "string | false", default: `"b"`, description: "The key that, with ⌘ or Ctrl, shows and hides it." },
      { name: "SidebarProvider breakpoint", type: "number", default: "768", description: "Narrower than this many px, the sidebar lies over the content rather than beside it." },
      { name: "Sidebar collapsible", type: `"offcanvas" | "icon" | "none"`, default: `"offcanvas"`, description: "How it collapses: off the edge, down to a rail of its icons, or not at all." },
      { name: "Sidebar side", type: `"start" | "end"`, default: `"start"`, description: "The edge of the content it's on. Put it after the content for the end." },
      { name: "Sidebar value", type: "string | null", description: "The open row's value, when controlled." },
      { name: "Sidebar defaultValue", type: "string | null", description: "The row open to start with, when uncontrolled." },
      { name: "Sidebar onValueChange", type: "(value: string) => void", description: "Called as another row is opened." },
      { name: "SidebarMenuButton value", type: "string", description: "What the row is known by to the Sidebar's value, which a press on it sets. Also on SidebarMenuSubButton." },
      { name: "SidebarMenuButton isActive", type: "boolean", description: "Marks the open row yourself, in place of value. Also on SidebarMenuSubButton." },
      { name: "SidebarMenuButton render", type: "ReactElement", description: `An element to draw the row as, in place of a button: <a href="…" />, or a router's link. Also on SidebarMenuSubButton.` },
      { name: "SidebarMenuButton size", type: `"sm" | "default" | "lg"`, default: `"default"`, description: "lg is a taller row that holds anything." },
      { name: "SidebarMenuButton tooltip", type: "ReactNode", description: "Its label, shown beside it once the sidebar is down to its icons." },
      { name: "SidebarGroup collapsible", type: "boolean", description: "Lets its label show and hide its content. Also on SidebarMenuItem, for the rows under it, with defaultOpen, open and onOpenChange." },
      { name: "SidebarMenuAction showOnHover", type: "boolean", description: "Shows it only while the pointer or the keyboard is on its row." },
      NATIVE("Each part's element"),
    ],
  },
  toolbar: {
    title: "Toolbar",
    lead: "The bar across the top of a window, its buttons gathered into groups of glass.",
    usage: `import { Toolbar, ToolbarTitle } from "glisse";\n\n<Toolbar\n  aria-label="Library"\n  items={[\n    [{ label: "Back", icon: <ChevronLeft /> }],\n    <ToolbarTitle title="Library" subtitle="24 albums" />,\n    "spacer",\n    <SearchField />,\n  ]}\n/>`,
    examples: [
      { name: "toolbar", scene: "plain", without: ["ventura", "sonoma", "ipad", "sky"], height: 200 },
      {
        name: "window",
        title: "In a window",
        text: "With a sidebar beside it and the controls under it, as in a macOS window.",
        scene: "sonoma",
        without: ["ipad"],
        height: 540,
      },
    ],
    props: [
      {
        name: "items",
        type: "ToolbarEntry[]",
        description: "What it holds, in order. An array of { label, icon, onSelect, href, target, disabled, pressed } is a group of buttons on one piece of glass, one with an href being a link, which pressed doesn't apply to; \"spacer\" pushes what follows to the far end; anything else sits in the bar as it is, a field at the buttons' height and on their glass.",
      },
      {
        name: "ToolbarTitle title",
        type: "ReactNode",
        description: "The window's title, in the bar: a folder, a page, who a conversation is with. Too long for its room, it's cut short before the buttons give way.",
      },
      { name: "ToolbarTitle subtitle", type: "ReactNode", description: "A smaller line under the title that says more: how many items, where it is." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  "scroll-area": {
    title: "Scroll Area",
    lead: "A view that scrolls under a bar: what passes behind the bar blurs and fades.",
    usage: `import { ScrollArea, Toolbar } from "glisse";\n\n<div style={{ position: "relative", display: "flex", flexDirection: "column", height: 400 }}>\n  <Toolbar style={{ position: "absolute", inset: "0 0 auto", zIndex: 1 }} items={items} />\n  <ScrollArea bar={52}>…</ScrollArea>\n</div>`,
    examples: [{ name: "scroll-area", scene: "plain", height: 400 }],
    notes: (
      <>
        <p>
          Lay your bar over the area's top and give its depth as <code>bar</code>. A <code>foot</code> does the same at the bottom.
        </p>
        <h2>In a sidebar</h2>
        <p>
          Wrap <code>SidebarContent</code> in the area, and the header and footer are laid over it for you.
        </p>
        <Code>{`<Sidebar>
  <SidebarHeader>
    <SidebarTrigger />
    <SearchField placeholder="Search" />
  </SidebarHeader>
  <ScrollArea bar={102} foot={56}>
    <SidebarContent>…</SidebarContent>
  </ScrollArea>
  <SidebarFooter>…</SidebarFooter>
</Sidebar>`}</Code>
      </>
    ),
    props: [
      { name: "bar", type: "number | string", description: "How deep the bar over its top is, in px or as a CSS length." },
      { name: "foot", type: "number | string", description: "How deep what lies over its bottom is, such as a sidebar's footer. What scrolls softens under it too." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  input: {
    title: "Input",
    lead: "A text field on glass.",
    usage: `import { Input } from "glisse";\n\n<Input aria-label="Name" placeholder="Name" />`,
    examples: [
      { name: "input", without: ["ventura"] },
      {
        name: "input-trailing",
        without: ["ventura"],
        title: "At its far end",
        text: "trailing puts a unit, a key or a button after the text; clearable adds the button that empties it.",
      },
    ],
    props: [
      { name: "value", type: "string", description: "The text, when controlled." },
      { name: "defaultValue", type: "string", default: `""`, description: "The starting text, when uncontrolled." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called as the text changes." },
      { name: "icon", type: "ReactNode", description: "Shown before the text." },
      { name: "trailing", type: "ReactNode", description: "Shown after the text: a unit, a key, a button." },
      { name: "clearable", type: "boolean", default: "false", description: "Whether it has a button that clears it, once it has text. A search field has one unless this is false." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      NATIVE("InputHTMLAttributes<HTMLInputElement>"),
    ],
  },
  "search-field": {
    title: "Search Field",
    lead: "An input for searching: a magnifier, a placeholder and a clear button.",
    usage: `import { SearchField } from "glisse";\n\n<SearchField aria-label="Search" />`,
    examples: [
      { name: "search-field", without: ["ventura", "sky"] },
      {
        name: "search-field-shortcut",
        without: ["ventura", "sky"],
        title: "A key that brings the caret",
        text: "A kbd in trailing shows the key until there's text, when the clear button takes its place.",
      },
    ],
    props: [NATIVE(`Omit<InputProps, "type">`)],
  },
  checkbox: {
    title: "Checkbox",
    lead: "A checkbox, as on macOS. It's the browser's own input.",
    usage: `import { Checkbox } from "glisse";\n\n<label><Checkbox defaultChecked /> Show hidden files</label>`,
    examples: [{ name: "checkbox", scene: "plain", without: ["ipad", "sky"] }],
    props: [
      { name: "checked", type: "boolean", description: "Whether it's ticked, when controlled." },
      { name: "defaultChecked", type: "boolean", default: "false", description: "Whether it starts ticked, when uncontrolled." },
      { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called as it's ticked or unticked." },
      { name: "indeterminate", type: "boolean", default: "false", description: "Neither on nor off: some of what it stands for is on." },
      NATIVE("InputHTMLAttributes<HTMLInputElement>"),
    ],
  },
  combobox: {
    title: "Combobox",
    lead: "A field of glass that lists what matches as you type.",
    usage: `import { Combobox } from "glisse";\n\n<Combobox aria-label="City" items={[{ value: "Lisbon" }, { value: "Paris" }]} onValueChange={setCity} />`,
    examples: [
      { name: "combobox", without: ["sky"], height: 380 },
      {
        name: "combobox-modal",
        scene: "plain",
        height: 220,
        title: "In a modal",
        text: "The list opens over whatever the field is in.",
      },
    ],
    props: [
      { name: "items", type: "ComboboxItem[]", description: "What can be chosen: a value, optionally a label to read as, and optionally disabled." },
      { name: "value", type: "string | null", description: "The chosen item's value, or null with none chosen, when controlled." },
      { name: "defaultValue", type: "string | null", default: "null", description: "The value it starts with, when uncontrolled." },
      { name: "onValueChange", type: "(value: string | null) => void", description: "Called as an item is chosen, and with null as the field is left empty." },
      { name: "inputValue", type: "string", description: "What's typed in the field, when controlled." },
      { name: "onInputValueChange", type: "(text: string) => void", description: "Called as what's typed changes, as to fetch the items that match it." },
      { name: "filter", type: "(item: ComboboxItem, text: string) => boolean", description: "Whether an item is listed for what's typed. Defaults to its label holding it, in either case." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its field's height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      { name: "empty", type: "ReactNode", default: '"No results"', description: "What the list says when nothing matches." },
      { name: "icon", type: "ReactNode", description: "Shown before the text." },
      { name: "name", type: "string", description: "Submits the chosen value with a form under this name." },
      NATIVE("InputHTMLAttributes<HTMLInputElement>"),
    ],
  },
  "radio-group": {
    title: "Radio Group",
    lead: "A choice of one from a few, as macOS radio buttons. They're the browser's own inputs.",
    usage: `import { RadioGroup } from "glisse";\n\n<RadioGroup aria-label="Appearance" defaultValue="auto" items={[{ value: "auto", label: "Automatic" }]} />`,
    examples: [{ name: "radio-group", scene: "plain", without: ["ipad", "sky"] }],
    props: [
      { name: "items", type: "RadioGroupItem[]", description: "Its choices: a value, a label, and optionally disabled." },
      { name: "value", type: "string | null", description: "The chosen item's value, when controlled." },
      { name: "defaultValue", type: "string | null", default: "null", description: "The item chosen to start with, when uncontrolled." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called as another item is chosen." },
      { name: "name", type: "string", description: "The name its value is submitted under in a form." },
      { name: "orientation", type: `"vertical" | "horizontal"`, default: `"vertical"`, description: "Whether its items run down the page or across it." },
      { name: "disabled", type: "boolean", description: "Turns every item off." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  stepper: {
    title: "Stepper",
    lead: "Two buttons on one piece of glass that step a number down or up.",
    usage: `import { Stepper } from "glisse";\n\n<Stepper aria-label="Copies" defaultValue={1} min={1} max={10} />`,
    examples: [{ name: "stepper", without: ["ipad", "sky"] }],
    props: [
      { name: "value", type: "number", description: "Its number, when controlled." },
      { name: "defaultValue", type: "number", default: "0", description: "The number it starts at, when uncontrolled." },
      { name: "onValueChange", type: "(value: number) => void", description: "Called as the number changes." },
      { name: "min", type: "number", description: "The least it goes down to." },
      { name: "max", type: "number", description: "The most it goes up to." },
      { name: "step", type: "number", default: "1", description: "How much a press adds or takes away." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      { name: "name", type: "string", description: "The name its value is submitted under in a form." },
      { name: "disabled", type: "boolean", description: "Turns both buttons off." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  select: {
    title: "Select",
    lead: "A button of glass that shows one choice and pops up the rest. The list is the browser's own.",
    usage: `import { Select } from "glisse";\n\n<Select aria-label="Appearance" items={[{ value: "auto", label: "Automatic" }]} />`,
    examples: [{ name: "select", without: ["ipad"] }],
    props: [
      { name: "items", type: "SelectItem[]", description: "Its choices: a value, a label, and optionally disabled." },
      { name: "value", type: "string", description: "The chosen item's value, when controlled." },
      { name: "defaultValue", type: "string", description: "The item chosen to start with, when uncontrolled. Defaults to the first." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called as another item is chosen." },
      { name: "size", type: `"sm" | "md" | "lg"`, description: "Its height: 28, 32 or 40 px. With none, its own, or the size of the Modal it's in." },
      NATIVE("SelectHTMLAttributes<HTMLSelectElement>"),
    ],
  },
  progress: {
    title: "Progress",
    lead: "A bar that fills as something gets done, as a macOS progress bar.",
    usage: `import { Progress } from "glisse";\n\n<Progress aria-label="Uploading" value={0.4} />`,
    examples: [{ name: "progress", scene: "plain" }],
    props: [
      { name: "value", type: "number", description: "How far along it is, from 0 to max. Left out, it isn't known, and the bar keeps moving." },
      { name: "max", type: "number", default: "1", description: "The value at which it's done." },
      NATIVE("HTMLAttributes<HTMLDivElement>"),
    ],
  },
  spinner: {
    title: "Spinner",
    lead: "Spokes that light in turn while something of unknown length goes on, as a macOS spinning progress indicator.",
    usage: `import { Spinner } from "glisse";\n\n<Spinner aria-label="Loading messages" />`,
    examples: [
      { name: "spinner", scene: "plain" },
      { name: "spinner-button", scene: "plain", title: "In a button", text: "A Button with loading shows one in its icon's place, keeps its look and takes no presses." },
    ],
    props: [
      { name: "size", type: `"sm" | "md" | "lg"`, default: `"md"`, description: "How wide it is: 16, 20 or 32 px." },
      { name: "aria-label", type: "string", default: `"Loading"`, description: "What it's waiting on, for a screen reader." },
      NATIVE("HTMLAttributes<HTMLSpanElement>"),
    ],
  },
};

function Component({ doc }: { doc: Doc }) {
  return (
    <Page title={doc.title} lead={doc.lead}>
      {doc.examples.map((example, index) => (
        <section key={example.name}>
          {example.title && <h2>{example.title}</h2>}
          {example.text && <p>{example.text}</p>}
          {/* The Glass page's lens is the one to play with: the sliders set it. */}
          {example.name === "glass-lens" ? (
            <LensDemo height={example.height ?? 360} />
          ) : (
            <Example name={example.name} scene={example.scene} without={example.without} height={example.height} bleed={example.bleed} />
          )}
          {index === 0 && (
            <>
              <h2>Usage</h2>
              <Code>{doc.usage}</Code>
            </>
          )}
        </section>
      ))}
      <h2>Props</h2>
      <Props rows={doc.props} />
      {doc.notes}
    </Page>
  );
}

export interface Route {
  path: string;
  title: string;
  render: () => ReactNode;
}

export const SECTIONS: { title: string; routes: Route[] }[] = [
  {
    title: "Getting started",
    routes: [
      { path: "/", title: "Introduction", render: () => <Introduction /> },
      { path: "/docs/installation", title: "Installation", render: () => <Installation /> },
      { path: "/docs/theming", title: "Theming", render: () => <Theming /> },
      { path: "/docs/skill", title: "Agent skill", render: () => <Skill /> },
    ],
  },
  {
    title: "Components",
    routes: Object.entries(COMPONENTS).map(([slug, doc]) => ({
      path: `/docs/components/${slug}`,
      title: doc.title,
      render: () => <Component doc={doc} />,
    })),
  },
];

/** macOS's more involved modals rebuilt with Modal, to see what it can hold. Not in the navigation. */
export const TRYOUT: Route = {
  path: "/try/modals",
  title: "Modal try-outs",
  render: () => (
    <Page title="Modal try-outs" lead="macOS's more involved modals, rebuilt with Modal as it is.">
      <h2>Wi-Fi details</h2>
      <Example name="modal-network" height={200} />
      <h2>Save panel</h2>
      <Example name="modal-save" height={200} />
      <h2>Print</h2>
      <Example name="modal-print" height={200} />
      <h2>Add account</h2>
      <Example name="modal-assistant" height={200} />
    </Page>
  ),
};

export const ROUTES: Route[] = SECTIONS.flatMap((section) => section.routes);
