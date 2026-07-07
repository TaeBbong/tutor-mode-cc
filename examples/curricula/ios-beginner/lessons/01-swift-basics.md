# Lesson 1 — Swift Optionals

## Concept

Swift makes "this value might be missing" part of the type system. A `String?` is an `Optional<String>`: it either holds a `String` or it is `nil`. The compiler forces you to handle the missing case before you can use the value — this is how Swift eliminates a whole class of null-pointer crashes at compile time.

The main unwrapping tools:

- `if let name = maybeName { ... }` — unwrap for a scoped block; the happy path is nested inside.
- `guard let name = maybeName else { return ... }` — unwrap or bail out early; the happy path continues un-nested, which reads well in functions with preconditions.
- `maybeName ?? "fallback"` — nil-coalescing: use a default when nil.
- `maybeName!` — force unwrap. Crashes on nil. Treat as a code smell in this lesson.

**Comparison for Flutter developers** (per curriculum, this comparison is helpful): Swift's `String?` is close in spirit to Dart's nullable `String?` with sound null safety — but Swift's `if let` / `guard let` are explicit unwrapping *statements*, where Dart mostly relies on flow analysis (promotion) and `??`/`!`.

## Why it matters

Every real API surface (JSON, user input, dictionaries) hands you optionals. Handling them idiomatically is the difference between Swift that fights you and Swift that reads cleanly.

## Exercise

Create `Sources/UserFormatter.swift` and implement:

```swift
func formatUsername(_ name: String?) -> String
```

Rules:

- Returns `"Guest"` when `name` is `nil`.
- Returns `"Guest"` when the trimmed name is empty (whitespace-only counts as empty).
- Otherwise returns the name with leading/trailing whitespace trimmed.

Suggested first step: handle only the `nil` case with `guard let`, return a placeholder for the rest, and build up from there.

If you have a Swift toolchain, you can add a small test and run `swift test` (the tutor will ask you to run this manually — it is not auto-executed).

## Hint boundaries

- Hint 1 territory: which unwrapping tool fits a "bail out early" shape.
- Hint 3+ territory: the trimming API name (`trimmingCharacters(in:)`).
- The full function body is only shown as a last resort, after several hints.

## Checkpoint

You will be asked to:

1. Explain what `Optional` means and why Swift has it.
2. Explain `if let` vs `guard let` and when you'd pick each.
3. Show your `formatUsername` handling: `nil`, `""`, `"   "`, `"  june  "`.
