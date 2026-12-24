# Development blog

Write a post when Pete asks for one. Use the session, the relevant diff and tests, and the [development log](../DEVELOPMENT_LOG.md) to reconstruct the work.

- Open with the goal, what the app can do now, and what that makes possible. Keep future work distinct from shipped behavior. Mention verification where it supports a specific claim.
- When writing in Pete’s voice, show him directing the work. Use first person for product goals and instructions that shaped the outcome or the method. Explain the design tradeoff and what the user gains.
- Describe the agent workflow when it matters, including a checkpoint commit, agent self-review, and independent review by a second agent when used. Explain what each pass caught, why it mattered, and what changed as a result.
- Skip conversational mechanics such as pauses and feedback handoffs. Include setup details only when they affected the outcome. Give future features enough context to show the direction, and leave detailed implementation rules in the roadmap.
- Use sequential post numbers. Keep screenshots in `assets/` with the post number as a filename prefix, such as `001-audacity-tracks.png`. Use relative image links and identify the source in the surrounding text.

[Dev Blog 001 - Design Principals and Base Prototype](001-design-principals-and-base-prototype.md) shows the format.

[Dev Blog 002 - Assemble and Vary](002-assemble-and-vary.md) covers the second iteration.
