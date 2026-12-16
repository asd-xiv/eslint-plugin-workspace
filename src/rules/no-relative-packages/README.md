# `@asd14/workspace/no-relative-packages`

> Report an import of another package of an npm workspace by a path into its
> folder, in place of its package name

```js
// eslint.config.js, at the workspace root
import workspacePlugin from "@asd14/eslint-plugin-workspace"

export default [
  {
    files: ["*/*/src/**/*.js"],
    plugins: { "@asd14/workspace": workspacePlugin },
    rules: { "@asd14/workspace/no-relative-packages": "error" },
  },
]
```

## Examples

The config above, on this workspace:

```text
acme/
├── package.json   # "workspaces": ["apps/*", "libs/*", "configs/*"]
└── libs/
    ├── hooks/     # @acme/hooks
    └── ui/        # @acme/ui
```

**Incorrect**:

```js
// libs/hooks/src/index.js
import { Button } from "../../ui/src/button.js"
// => Import "@acme/ui" by its package name, not by a path into its folder
```

**Correct**:

```js
// libs/hooks/src/index.js
import { Button } from "@acme/ui"
```

```js
// libs/ui/src/table/header/header.js
import { sortRows } from "../utils/sort-rows.js" // the utils of its own module
import { formatDate } from "../../utils/format-date.js" // the utils of its own package
```

## Options

The rule has no options.
