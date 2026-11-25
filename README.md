# Music Lab

Music Lab is an offline-first tool for making electronic music by assembling and shaping musical ideas. The working name is provisional.

The first milestone is a Mac-first prototype: choose and vary preset parts, arrange them into a short song, save the project and render audio. An iPhone experience is a future target, not a requirement for the first prototype.

- [Project vision and product model](docs/VISION.md)
- [Active work and near-term milestones](docs/ROADMAP.md)
- [Development log](docs/DEVELOPMENT_LOG.md)
- [Engineering and review practices](docs/ENGINEERING.md)
- [Sound and asset policy](docs/SOUNDS.md)

## Audio spike

Requires Node.js 24 or later. Run `npm ci`, then `npm run dev` and open the local address shown in the terminal. Press Play to start the synthesized groove; change tempo and key during playback, and press Stop to silence it. The application and its synthesized sounds run without a network once dependencies are installed. This spike does not save projects or render audio files.

Run `npm run check` for formatting, lint, tests, type checking and a production build. `npm run build` writes the offline-capable static application to `dist/`; serve that directory locally to try the production build.
