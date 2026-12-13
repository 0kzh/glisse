[https://github.com/user-attachments/assets/a970f7fb-32fb-4275-9726-012861f1c5cf

[Glisse](https://glisse.kelvinzhang.ca) is a faithful implementation of Apple's Liquid Glass for the web.

## Usage

To start using the library, install it in your project:

```bash
npm install glisse
```

Then use the components anywhere. Their styles come with them.

```tsx
import { Button, Switch } from "glisse";

function Settings() {
  return (
    <div>
      <Switch aria-label="Wi-Fi" defaultChecked />
      <Button variant="filled">Continue</Button>
    </div>
  );
}
```

## Documentation

See every component, with live examples and code, at [glisse.kelvinzhang.ca](https://glisse.kelvinzhang.ca).

## Agent skill

[`skills/glisse`](skills/glisse) teaches coding agents to use Glisse: which component to reach for, how to compose and theme them, and the mistakes to avoid. Add it to your project with:

```sh
npx skills add 0kzh/glisse
```

Claude Code: `/plugin marketplace add 0kzh/glisse`, then `/plugin install glisse@glisse`. Codex: add `0kzh/glisse` as a plugin marketplace (`.agents/plugins/marketplace.json`).

## Docs site

The docs live in `site/`, and run against the library's source:

```sh
npm install            # the library's dependencies, which the site's type check needs too
cd site && npm install
npm run dev            # http://localhost:5199
```

## License

MIT
](https://github.com/user-attachments/assets/a970f7fb-32fb-4275-9726-012861f1c5cf

[Glisse](https://glisse.kelvinzhang.ca) is a faithful implementation of Apple's Liquid Glass for the web.

## Usage

To start using the library, install it in your project:

```bash
npm install glisse
```

Then use the components anywhere. Their styles come with them.

```tsx
import { Button, Switch } from "glisse";

function Settings() {
  return (
    <div>
      <Switch aria-label="Wi-Fi" defaultChecked />
      <Button variant="filled">Continue</Button>
    </div>
  );
}
```

## Documentation

See every component, with live examples and code, at [glisse.kelvinzhang.ca](https://glisse.kelvinzhang.ca).

## Agent skill

[`skills/glisse`](skills/glisse) teaches coding agents to use Glisse: which component to reach for, how to compose and theme them, and the mistakes to avoid. Add it to your project with:

```sh
npx skills add 0kzh/glisse
```

Claude Code: `/plugin marketplace add 0kzh/glisse`, then `/plugin install glisse@glisse`.

Codex:

```sh
codex plugin marketplace add 0kzh/glisse
codex plugin add glisse@glisse
```

## Docs site

The docs live in `site/`, and run against the library's source:

```sh
npm install            # the library's dependencies, which the site's type check needs too
cd site && npm install
npm run dev            # http://localhost:5199
```

## License

MIT
)
