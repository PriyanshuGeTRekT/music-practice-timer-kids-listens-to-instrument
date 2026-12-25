# Contributing to TuneClimber

Bug reports, ideas and pull requests are welcome.

## Run and test

```bash
npx serve .
node test/engine.test.js

# optional: the whole page in Chrome with a fake microphone
npm i --no-save playwright-core
node test/browser.test.js
```

## Style

- Plain HTML, CSS and JavaScript. No framework, no build step, nothing loaded from other servers.
- Everything stays on the user's device.
- It must work with a finger on a phone as well as with a mouse and keyboard.
- Words on the screen are short enough for a child who has just learned to read.
- A change to the listening code needs a test with generated sound in `test/engine.test.js`.
- Only describe what you really tested, and update `README.md` and `CHANGELOG.md` when something changes.

## Privacy reminder

Look at your screenshots before you post them. Remove faces, names and anything private. Do not attach recordings of children.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
