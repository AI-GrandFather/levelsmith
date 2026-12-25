# Contributing

The easiest way to help is to add a puzzle type. Copy a file in `src/games/`, add it to `games` in `src/index.mjs`, and add a two-line test file like `test/unblock.test.mjs`. The shared checks compare your solver with a plain breadth-first search, so a wrong heuristic fails the tests.

Run `npm test` before opening a pull request.
