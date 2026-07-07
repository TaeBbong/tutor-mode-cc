# Lesson 2 — Tracing the Registration Flow

## Concept

Most well-structured packages separate the *declared* API from its *implementation*: an abstract class (or interface) declares `registerSingleton`, and a concrete implementation class does the work. Tracing a call path means walking:

```text
public method declaration
→ implementing class
→ helper/internal method it delegates to
→ the data structure where the result ends up
```

Useful tracing moves:

- Search for the method name across the repo (`grep -rn "registerSingleton" lib/`).
- Distinguish the *declaration* (often abstract, documented) from the *implementation* (has a body).
- When you reach the implementation, ask: what record/object does it build, and into what collection does it put it?

## Why it matters

"Where does this call actually go, and where does the state live?" is the single most common question when debugging or extending third-party code. A service locator is a great practice target because its whole job is storing and retrieving registrations.

## Exercise

Trace `registerSingleton` (or, if the API differs in your version, any singleton-registration method):

1. Find the public declaration. Which file? Abstract or concrete?
2. Find the implementation. Which class implements it, and what does the method body actually do (delegation counts — follow it one level down)?
3. Where is the registration stored? Name the collection/field and describe what a stored entry contains (factory function? instance? type keys?).
4. High level lifecycle: what happens later when someone calls `get<T>()`, and what do `reset`/`unregister` do to the stored entry?

Report your trace as a short call-path write-up in chat.

Suggested first step: do only step 1 and report back before going deeper.

## Hint boundaries

- Hint 1 territory: the declaration/implementation split and how to search for it.
- Hint 2 territory: which files contain the abstract API vs the implementation.
- Hint 3+ territory: the name of the internal registration data structure.

## Checkpoint

You will be asked to walk through your trace. It passes when the public method, implementation location, storage structure, and high-level lifecycle are all correctly identified.
