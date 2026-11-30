# Code organization

## Purpose

Give every file in `apps/web` one kind of code, named by its suffix, so what a file holds and who may import it can be read from file names alone. [`web.md` WEB-001](web.md#web-001--one-place-for-each-kind-of-code) decides which folder code lives in; this standard decides how code splits into files inside that folder.

## Scope

Applies to every `.ts` and `.tsx` file under `apps/web/src/`, `api/` included, except:

- `components/ui/`: shadcn/ui's code as its CLI installs it (web WEB-004). Running `shadcn add` again would overwrite a split.
- `routes/`: web WEB-002 already limits a route file to its route definition.
- `main.tsx`: the entry point, which creates the router and renders the app.
- `lib/utils.ts`: shadcn/ui's `cn`, at the path `components.json` fixes and every `components/ui/` file imports.
- The files [`data-layer.md` DL-001](data-layer.md#dl-001--one-folder-per-resource-one-hook-per-file) fixes the content of: `api/client.ts`, `api/query-client.ts` and each `api/<resource>/queries.ts`. A query factory is one object, not a constants file.
- Generated files (`*.gen.ts`), test files (`*.test.ts(x)`, `*.acceptance.test.ts(x)`, `test-setup.ts`) and `apps/web/e2e/`.

Each rule is enforced by its own `wandr/*` rule in `packages/oxlint-plugin-wandr/`, built as [`lint-rules.md`](lint-rules.md) describes, its message naming the ORG rule and the fix. A rule marked *not yet implemented* binds all the same. Files written before this standard don't all follow it yet; their layout is not a precedent.

**MUST**, **MUST NOT**, **SHOULD** and **MAY** follow RFC 2119.

## The pattern

Every rule below is a part of this example. Before, one file held two components, their props, the form's helpers and a constant:

```tsx
// features/auth/credentials-form.tsx
type Issue = NonNullable<ErrorBody['error']['issues']>[number]
type CredentialsFormProps = { submitLabel: string /* … */ }
const bodyOf = (error: unknown): ErrorBody | undefined => /* … */
const formMessageOf = (error: unknown, issues: Issue[] /* … */) => /* … */
const fieldIssues = (issues: Issue[], name: string) => /* … */
const fieldNames = ['email', 'password'] as const
type FieldName = (typeof fieldNames)[number]
type CredentialFieldProps = { name: FieldName; label: string /* … */ }
const CredentialField = (props: CredentialFieldProps) => /* … */
export const CredentialsForm = (props: CredentialsFormProps) => /* … */
```

After, each kind sits in its own sibling file:

```
features/auth/
  credentials-form.tsx            CredentialsForm
  credentials-form.types.ts       CredentialsFormProps, Issue
  credentials-form.utils.ts       bodyOf, formMessageOf, fieldIssues
  credential-field.tsx            CredentialField
  credential-field.types.ts       CredentialFieldProps
  credentials.constants.ts        fieldNames   (read by credentials-form.tsx and credentials.types.ts)
  credentials.types.ts            FieldName    (read by credentials-form.tsx and credential-field.types.ts)
```

```tsx
// features/auth/credential-field.tsx
import type { CredentialFieldProps } from './credential-field.types'

export const CredentialField = ({ name, label, errors, inputRef, onChange, ...input }: CredentialFieldProps) => {
  // …
}
```

```ts
// features/auth/credentials.types.ts
import type { fieldNames } from './credentials.constants'

export type FieldName = (typeof fieldNames)[number]
```

## Kinds of code

### ORG-001 — One kind of code per file

Every file MUST be named for exactly one kind, and MUST hold nothing at its top level but that kind and its imports:

| Kind | File | Holds |
| --- | --- | --- |
| component | `<name>.tsx` | one React component ([ORG-002](#org-002--one-component-per-file)) |
| hook | `use-<name>.ts` | one hook ([ORG-003](#org-003--one-hook-per-file)) |
| types | `<name>.types.ts` | `type` and `interface` declarations, props included ([ORG-004](#org-004--props-are-declared-in-a-types-file)) |
| utils | `<name>.utils.ts` | pure functions ([ORG-005](#org-005--utils-are-pure)) |
| constants | `<name>.constants.ts` | `const` values that aren't functions |

`<name>` is kebab-case (workspace WS-008). A component's types, utils and constants files sit beside its `.tsx`, under the same `<name>`.

Enforced by `wandr/one-kind-per-file` (not yet implemented)

#### Rationale

An agent finds each kind of code in one predictable place, by name, without reading the file. A pure function kept out of a component is unit-tested without rendering anything.

### ORG-002 — One component per file

A `.tsx` file MUST hold exactly one component, named after the file: `CredentialField` in `credential-field.tsx`, never inside `credentials-form.tsx`.

Enforced by `wandr/one-component-per-file` (not yet implemented)

### ORG-003 — One hook per file

A hook file MUST hold exactly one hook, named after the file: `useFailedOffline` in `use-failed-offline.ts`. This is data-layer DL-001's rule for `api/`, applied everywhere.

Beside its hook, a hook file MAY declare top-level functions it does not export, when the hook needs a reference that stays the same across renders, such as the `subscribe` that `useSyncExternalStore` takes. A function the hook could take from a `.utils.ts` file MUST live there instead.

```ts
// lib/hooks/use-online.ts
const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)
```

Enforced by `wandr/one-hook-per-file` (not yet implemented)

### ORG-004 — Props are declared in a types file

A component's props MUST be a named type from a `.types.ts` file, imported with `import type`. A `.tsx` file MUST NOT declare a `type` or `interface`, and its component MUST NOT annotate its props with an inline object type.

#### Good
```tsx
// api/query-provider.tsx
import type { QueryProviderProps } from './query-provider.types'

export const QueryProvider = ({ children }: QueryProviderProps) => (/* … */)
```

#### Bad
```tsx
export const QueryProvider = ({ children }: { children: ReactNode }) => (/* … */)
```

Enforced by `wandr/props-in-types-file` (not yet implemented)

### ORG-005 — Utils are pure

A `.utils.ts` file MUST hold only functions whose result depends only on their arguments: no React, no I/O, no time or randomness, the meaning of pure in workspace WS-003. It MUST NOT import from `react`, and its functions MUST NOT call a hook or reach `window`, `document`, `navigator`, `localStorage`, `addEventListener`, `fetch`, `Date.now()`, `new Date()` without an argument, `Math.random()` or `crypto`.

Enforced by `wandr/pure-utils` (not yet implemented)

## Reuse

Who may import a types, utils or constants file is decided by its name and its importers' names:

| Level | File | Imported by |
| --- | --- | --- |
| 1, owned | `<name>.<kind>.ts` beside `<name>.tsx` | that component's own `<name>.*` files |
| 2, shared in a feature | `<concept>.<kind>.ts` in the feature, with no `<concept>.tsx` beside it | any file in the feature |
| 3, shared across features | `lib/` for types, utils, constants and hooks; `components/` for components | any file (web WEB-003) |

### ORG-006 — A component's files are its own

A `<name>.types.ts`, `<name>.utils.ts` or `<name>.constants.ts` beside a `<name>.tsx` belongs to that component. Only files named `<name>.*` MAY import it.

#### Good
```ts
// features/auth/credentials-form.tsx
import { formMessageOf } from './credentials-form.utils'
```

#### Bad
```ts
// features/auth/sign-in-screen.tsx
import { bodyOf } from './credentials-form.utils'
```

The fix is to move `bodyOf` to `credentials.utils.ts` ([ORG-007](#org-007--code-moves-out-on-its-second-consumer)).

Enforced by `wandr/owned-files-private` (not yet implemented)

### ORG-007 — Code moves out on its second consumer

Code stays in its owner's files until a second file needs it. In the change that adds the second consumer, the code MUST move to the narrowest level both reach:

- Both in one feature: a file in the feature named after the concept, with no same-named `.tsx` beside it, such as `features/auth/credentials.utils.ts`.
- In two features: `lib/` or `components/`, as web WEB-003 requires. A hook that calls the API stays in `api/` (data-layer DL-001).

A component needs no move inside its feature: any file of the feature imports it from its `.tsx`.

Enforced by `wandr/owned-files-private` (not yet implemented) and `wandr/no-cross-feature-imports`, which reject the second consumer's import until the code moves. That a level 2 or 3 file has a second consumer is a review check: it depends on every importer, not one file.

#### Rationale

Reuse is read from file names and import specifiers, so it is detected mechanically instead of judged, and nothing is shared before something needs it.
