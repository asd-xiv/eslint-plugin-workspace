# `@asd14/workspace/enforce-boundaries`

> Report an import between the packages of an npm workspace that a constraint
> forbids. A constraint selects packages by `private`, `keywords` and parent
> folder

```js
// eslint.config.js, at the workspace root
import workspacePlugin from "@asd14/eslint-plugin-workspace"

export default [
  {
    files: ["*/*/src/**/*.js"],
    plugins: { "@asd14/workspace": workspacePlugin },
    rules: {
      "@asd14/workspace/enforce-boundaries": [
        "error",
        {
          type: { default: "library", byFolder: { apps: "app", configs: "config" } },
          constraints: [
            // A public package imports only public packages
            { from: { visibility: "public" }, allow: { visibility: "public" } },
            // A library imports only libraries and configs, never an app
            { from: { type: "library" }, allow: { type: ["library", "config"] } },
            // A hooks package never imports a UI package
            { from: { keyword: "react-hooks" }, deny: { keyword: "react-ui" } },
          ],
        },
      ],
    },
  },
]
```

## Examples

The config above, on this workspace:

```text
acme/
├── package.json   # "workspaces": ["apps/*", "libs/*", "configs/*"]
├── apps/
│   └── web/       # @acme/web, private
├── configs/
│   └── lint/      # @acme/lint-config
└── libs/
    ├── hooks/     # @acme/hooks, keywords: ["react-hooks"]
    ├── secret/    # @acme/secret, private
    └── ui/        # @acme/ui, keywords: ["react-ui"]
```

**Incorrect**:

```js
// libs/hooks/src/index.js
import { key } from "@acme/secret"
// => "@acme/hooks" (visibility: public) may import only packages with visibility: public. "@acme/secret" has visibility: private, type: library

import { Button } from "@acme/ui"
// => "@acme/hooks" (keyword: react-hooks) may not import packages with keyword: react-ui. "@acme/ui" has visibility: public, type: library, keywords: [react-ui]

import { Card } from "../../ui/src/card.js"
// => "@acme/hooks" (keyword: react-hooks) may not import packages with keyword: react-ui. "@acme/ui" has visibility: public, type: library, keywords: [react-ui]
```

```js
// libs/secret/src/index.js
import { App } from "@acme/web"
// => "@acme/secret" (type: library) may import only packages with type: library | config. "@acme/web" has visibility: private, type: app
```

**Correct**:

```js
// libs/hooks/src/index.js
import config from "@acme/lint-config" // a public config
import { useY } from "./use-y.js" // a path inside its own package
import fs from "node:fs" // a Node built-in
import get from "lodash/get" // a package outside the workspace
```

```js
// apps/web/src/index.js
import { key } from "@acme/secret" // a private app imports a private library
```

A path into another package's folder counts as an import of that package. To
report the path itself, enable
[`no-relative-packages`](../no-relative-packages/README.md).

## Options

| Name          | Type           | Default                                | Description                            |
| :------------ | :------------- | :------------------------------------- | :------------------------------------- |
| `type`        | `TypeOption`   | `{ default: "library", byFolder: {} }` | How the rule gives each package a type |
| `constraints` | `Constraint[]` | `[]`                                   | The constraints each import must pass  |

**`TypeOption`**:

| Name       | Type                     | Default     | Description                                                               |
| :--------- | :----------------------- | :---------- | :------------------------------------------------------------------------ |
| `default`  | `string`                 | `"library"` | The type of a package when `byFolder` does not list its parent folder     |
| `byFolder` | `Record<string, string>` | `{}`        | Maps the name of a package's parent folder to a type, eg. `apps` to `app` |

**`Constraint`**: a package that matches `from` imports only packages that match
`allow`, and never a package that matches `deny`. A constraint needs `allow`,
`deny` or both.

| Name    | Type       | Default  | Description                                |
| :------ | :--------- | :------- | :----------------------------------------- |
| `from`  | `Selector` | required | The packages whose imports it checks       |
| `allow` | `Selector` | -        | The packages they may import, and no other |
| `deny`  | `Selector` | -        | The packages they may not import           |

**`Selector`**: the packages that match every field it lists. A field lists one
value or several, and a package matches when it has one of them. An empty
selector, `{}`, matches every package.

| Name         | Type                                         | Description                                               |
| :----------- | :------------------------------------------- | :-------------------------------------------------------- |
| `visibility` | `"public" \| "private"`, or an array of them | `"private"` when package.json has `"private": true`       |
| `type`       | `string \| string[]`                         | The type the rule gives the package, by the `type` option |
| `keyword`    | `string \| string[]`                         | One of the package.json `keywords`                        |
