# Engineering practices

## Code and documentation

- Write code for human readers: use clear names and cohesive responsibilities, and keep abstractions proportionate to the problem.
- Keep agent context files, documentation and comments matter-of-fact and intelligible without the context of the current commit. Describe what is true, not the story of the change. Omit explanations of self-evident behavior; document non-obvious constraints and tradeoffs when they help a future reader.
- Keep project data and musical rules separate from UI and audio-library details where practical. Distinguish musical time, audio time and UI time.
- Keep core workflows and required assets available offline.
- Use tests for meaningful behavior and failure modes. Keep automated checks and manual audio evaluation appropriate to the change.

## Review and cost

Use the smallest useful feedback loop. For ordinary changes, run relevant checks and inspect the diff. Use an independent review for meaningful features or refactors when requested or appropriate; small or routine changes do not automatically require one. Reserve broader review for milestones, significant architectural changes or explicit requests. Consider the consequences of a change, not just its size.

An independent reviewer should not inherit the author's implementation reasoning. Give it the diff and access to adjacent code as needed, with a concise prompt:

> Review this change as a software engineer encountering it for the first time. Focus on whether the abstractions make sense, responsibilities are clear, and the boundaries between new and existing code are clean. Look for unnecessary complexity, coupling, duplication, and obvious correctness or lifecycle problems.
>
> Report only actionable findings that materially affect the code. For each, identify the location, explain the consequence, and suggest a direction. Distinguish defects from judgment calls. If nothing merits a change, say so.

Address valid findings, discuss disagreements and rerun relevant checks. Request another review when the resulting changes warrant it. Broader reviews can examine project requirements, musical correctness, offline behavior and other cross-cutting concerns.

## Planned automation

When the TypeScript application is bootstrapped, establish strict type checking, formatting, focused linting, tests and a production build. Provide a documented local check command and run equivalent checks in CI. Choose the specific tools alongside the application framework.
