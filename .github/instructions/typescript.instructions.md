---
description: "Use when writing or modifying TypeScript files. Enforces strict TypeScript best practices including type safety, naming conventions, and idiomatic patterns."
applyTo: "**/*.ts,**/*.tsx"
---
# TypeScript Best Practices

## Strict Type Safety

- Enable and respect `strict: true` — never use `// @ts-ignore` or `// @ts-nocheck`
- Never use `any` — use `unknown` and narrow with type guards when the type is truly unknown
- Enable `noUncheckedIndexedAccess` — always handle potentially `undefined` index lookups
- Use exhaustive switches with `never` for the default case to catch unhandled variants
- Prefer `readonly` for properties and arrays that should not be mutated

## Types and Interfaces

- Use `interface` for object shapes and contracts (extendable, mergeable)
- Use `type` for unions, intersections, mapped types, and utility types
- Never use `enum` — prefer union types (`type Status = 'active' | 'inactive'`)
- Export types/interfaces alongside the functions that use them

## Functions

- Always explicitly type function return values for public/exported functions
- Use `readonly` parameter types where mutation is not intended
- Prefer named functions over anonymous for better stack traces
- Use function overloads only when union parameter types reduce clarity

## Naming Conventions

- `PascalCase` for types, interfaces, classes, and enums
- `camelCase` for variables, functions, and methods
- `UPPER_SNAKE_CASE` for constants
- Prefix interfaces with descriptive nouns — do NOT use the `I` prefix (`UserService`, not `IUserService`)
- Boolean variables/properties start with `is`, `has`, `can`, `should`

## Null and Undefined

- Prefer `undefined` over `null` unless interfacing with an API that uses `null`
- Use optional chaining (`?.`) and nullish coalescing (`??`) over manual checks
- Avoid non-null assertions (`!`) — narrow the type instead

## Error Handling

- Type-narrow caught errors: `catch (error) { if (error instanceof Error) ... }`
- Create custom error classes extending `Error` for domain-specific failures
- Never silently swallow errors in catch blocks

## Imports

- Use named exports/imports — avoid default exports
- Group imports: external deps → internal modules → types (separated by blank lines)
- Use `import type` for type-only imports
