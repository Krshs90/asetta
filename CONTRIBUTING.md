# Contributing to Asetta

Issues and pull requests are welcome, from students and from anyone else.

## Before you start

- **A small fix** (a bug, a typo, a missing test): open a pull request.
- **Anything bigger**: open an issue first, so we can agree on the approach before you spend time on it.
- **Looking for something to do?** All open work is in the [issues](https://github.com/P541M/asetta/issues), and [good first issues](https://github.com/P541M/asetta/labels/good%20first%20issue) are the easiest way in. See "Pick up an issue".
- **A security problem**: don't open an issue. See [SECURITY.md](SECURITY.md).

## Pick up an issue

- Comment on the issue to say you're taking it. If it's a list, say which part.
- Leave the ones labeled `needs maintainer`: they wait on a decision or on settings that only the maintainer can change.
- If you can't reproduce a bug from an issue, say so on the issue and it will be closed.
- If you find something else along the way, open a new issue for it and keep it out of your pull request.

## Set up

You need Node.js 22 and Java 11 or later, and no accounts or keys. Fork the repo, clone your fork, then:

```bash
npm install
npm run dev:local      # the platform, with sample data, on http://localhost:3000
npm run dev:landing    # the marketing site
```

`dev:local` prints the email and password to sign in with. More in the [README](README.md#getting-started).

## Make the change

- Read `CLAUDE.md` for the layout and the writing rules, which cover UI copy, docs, comments and commits.
- For the platform, read Part 1 of `apps/web/standards.md`, and Part 2 before changing a screen, its copy or an email. For the marketing site, read `apps/landing/CLAUDE.md`.
- Fix a logic bug with a test that fails first.
- Check UI changes in the light and dark themes and at phone width.
- A new field the browser writes to Firestore needs a change to `firestore.rules` and a case in its test suite.

## Check it

CI runs these on every pull request. Run them first (a change to Markdown files alone needs only `npm run check:copy`):

```bash
npm run lint && npm run format:check && npm run check:copy && npm run typecheck && npm test && npm run build
npm run test:rules     # after a change to firestore.rules or to anything the browser writes
```

The build needs an `apps/web/.env.local`. A plain copy of `apps/web/.env.example` is enough.

## Open the pull request

- One topic per pull request, against `main`.
- If it finishes an issue, write `Closes #<number>` in the description, and merging closes the issue. If it does only part of one, write `Part of #<number>`.
- Keep commit messages and the description short: what changed, and why if it isn't obvious.
- Credit people, not tools: no "Generated with" lines or tool names in commits or descriptions.
- The Vercel preview doesn't build for forks. That's expected, and CI is what counts.

## License

Your contribution is licensed under the same terms as the rest of the code, [AGPL-3.0-only](LICENSE). You keep your copyright, and there is no agreement to sign. The Asetta name and logo aren't part of the license ([README](README.md#license)).

Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).
