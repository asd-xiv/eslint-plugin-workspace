[![npm version](https://badge.fury.io/js/%40asd14%2Feslint-plugin-workspace.svg)](https://badge.fury.io/js/%40asd14%2Feslint-plugin-workspace)
![coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)
[![CI](https://github.com/asd-xiv/eslint-plugin-workspace/actions/workflows/main.yml/badge.svg)](https://github.com/asd-xiv/eslint-plugin-workspace/actions/workflows/main.yml)

# @asd14/eslint-plugin-workspace

> ESLint rules that check the imports between the packages of an npm workspace

## Table of contents

<!-- vim-markdown-toc GFM -->

- [Install](#install)
- [Rules](#rules)
- [Develop](#develop)
- [License](#license)

<!-- vim-markdown-toc -->

## Install

```sh
npm install --save-dev @asd14/eslint-plugin-workspace eslint
```

Needs Node `^26.13.0` and ESLint `^9.15.0`.

> [!IMPORTANT]\
> Run ESLint from the workspace root, because the rules read `workspaces` from
> the package.json in the folder ESLint runs in. In any other folder, they pass
> every file and print a `WorkspacePluginWarning`

## Rules

| Rule                                                                                | Description                                                                                                     |
| :---------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- |
| [`@asd14/workspace/enforce-boundaries`](src/rules/enforce-boundaries/README.md)     | Report an import between the packages of an npm workspace that a constraint forbids                             |
| [`@asd14/workspace/no-relative-packages`](src/rules/no-relative-packages/README.md) | Report an import of another package of an npm workspace by a path into its folder, in place of its package name |

## Develop

```text
src/
├── index.ts                  # the plugin
├── fixtures/workspace/       # the workspace the tests lint
├── rules/<rule>/
│   ├── <rule>.ts
│   ├── <rule>.test.ts        # RuleTester, on node:test
│   └── README.md
└── utils/                    # the units the rules share
    └── workspace.ts          # reads the packages of the workspace
```

| Script              | Does                                          |
| :------------------ | :-------------------------------------------- |
| `npm run lint`      | Runs ESLint                                   |
| `npm run typecheck` | Runs `tsc --noEmit` on code and tests         |
| `npm run unit-test` | Runs the tests with `node:test`               |
| `npm run coverage`  | Runs the tests, and fails under 100% coverage |

## License

Apache-2.0
