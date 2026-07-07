# Lesson 2 — SwiftUI State Basics

## Concept

A SwiftUI view is a value that *describes* UI: the framework calls your view's `body` and renders the result. When state changes, SwiftUI re-evaluates `body` and diffs the description — you never mutate the screen directly.

`@State` marks a piece of local, view-owned state:

```swift
@State private var count = 0
```

Mutating `count` tells SwiftUI this view is invalid; it re-runs `body`, and anything derived from `count` updates. The property is `private` by convention because `@State` is the view's *own* storage — parents should pass data in through init parameters or bindings, not reach into it.

**Comparison for Flutter developers** (the curriculum marks this comparison helpful): conceptually `@State` + `body` re-evaluation plays the role of `StatefulWidget`'s `State` + `setState()` + `build()`. The key difference: in SwiftUI mutation itself triggers invalidation — there is no explicit `setState(() { ... })` wrapper — and the view struct is recreated freely while `@State` storage persists outside it.

## Why it matters

"UI is a function of state" is the core mental model of SwiftUI. Once state ownership is clear, most SwiftUI confusion (why isn't my view updating? why did it reset?) resolves itself.

## Exercise

Create `Sources/CounterView.swift` with a tiny counter view:

- shows the current count in a `Text`
- has a `Button("Increment")` that increases the count

If you don't have Xcode/a Swift toolchain available, write the view out anyway and walk through what happens on tap — this lesson's checkpoint is rubric-based, not build-based.

Suggested first step: write the struct and the `@State` property before thinking about the button action.

## Hint boundaries

- Hint 1 territory: where the state should live and who owns it.
- Hint 3+ territory: the shape of `var body: some View` with a `VStack`.

## Checkpoint

You will be asked to:

1. Explain what `@State` does and why the property is `private`.
2. Contrast it conceptually with Flutter's `StatefulWidget`/`setState`.
3. Provide the CounterView code or a complete written walkthrough of one.
