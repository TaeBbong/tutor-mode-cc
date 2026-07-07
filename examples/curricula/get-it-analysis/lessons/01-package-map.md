# Lesson 1 — Package Map

## Concept

Before reading any implementation, expert code readers build a *map*: what the package promises (its public API) and where the mass of the code lives. For a Dart/Flutter package, the map almost always starts from three places:

1. `pubspec.yaml` — the package's name, description, and dependencies.
2. `lib/<package_name>.dart` — by convention, the entry point library. Its `export` statements define the public API surface.
3. `lib/src/` — implementation files that are *not* public unless exported.

The skill being trained: answer "what does this package do and where would I look first?" without reading everything.

## Why it matters

Tracing any bug or feature in an unfamiliar codebase starts with knowing its entry points. Ten minutes of mapping saves hours of aimless file-hopping.

## Prerequisite

Have the `get_it` source available locally. Any of these works:

- pub cache: `~/.pub-cache/hosted/pub.dev/get_it-<version>/` (Windows: `%LOCALAPPDATA%\Pub\Cache\hosted\pub.dev\`)
- a clone: `git clone https://github.com/fluttercommunity/get_it`

Tell your tutor where the source lives so review can check the same files.

## Exercise

Produce a short written map (in chat is fine):

1. One sentence: what is this package for?
2. Which file is the public entry point, and how did you determine that?
3. The 2–3 most important source files, one line each on their role.

Suggested approach: start from `pubspec.yaml` and `lib/`, then follow `export` statements. Skim declarations (`class`, `abstract`, method names) — do not read bodies yet.

## Hint boundaries

- Hint 1 territory: which file conventionally defines a Dart package's public surface.
- Hint 3+ territory: pointing at the specific `lib/` files worth listing.

## Checkpoint

You will be asked to present your map. It passes when you have correctly identified the entry point, stated the package purpose, and listed 2–3 real files with plausible roles.
