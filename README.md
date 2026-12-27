# year-diff

Your year on GitHub as a diff against the year before. Type a login, get a page.

**https://spidero.github.io/year-diff/**

![The year-diff page for spidero, 2026](docs/screenshot.png)

- Commits, pull requests opened and merged, issues, threads you commented on, reviews and new repositories, each as a red line for last year and a green line for this one.
- An unfinished year is compared with the same days of the previous year.
- A calendar of the year, longest streak, busiest day, hours, weekdays, repositories and languages.
- A title for the year with the rule that earned it printed next to it.
- A link to share (`/year-diff/en/<login>/<year>`) and a card to download as PNG or SVG.
- English and Polish, light and dark.

## How it works

The site is static and lives on GitHub Pages. There is no server and no analytics: the browser asks `api.github.com` directly, and finished results stay in the browser's local storage for up to six hours.

GitHub allows 10 anonymous searches a minute, so numbers arrive in stages and the page says how long the next batch will take. The hourly limit for other requests is 60 per network address.

### Private contributions

Anonymous requests see public activity only. The page has an optional field for a personal access token, which adds totals for private work. A classic token with no scopes is enough if private contributions are turned on in your profile. The token is sent only to `api.github.com`, is never stored, and is gone after a reload. A Content Security Policy blocks connections to any other host.

### What the numbers mean

- Commits come from the search API: default branches of public repositories, by author date. The search repeats a commit for every copy of a repository, so copies are removed. This is why the number can be lower than in GitHub's own search.
- Above 1000 results GitHub does not let a page list the commits, so copies cannot be removed. For such accounts only commits in their own repositories are counted, and the page says so. With a token the number comes from the profile instead.
- Threads and reviews are counted in the year the thread was opened.
- Forks are not counted as new repositories.

## Development

Plain JavaScript modules, no dependencies. Node 22 or newer.

```sh
node --test               # tests, offline
node tools/build.mjs      # src/ -> dist/
node tools/serve.mjs      # http://localhost:8097/year-diff/
```

To host a fork under another name, change `BASE` in `src/js/route.js`, `ORIGIN` in `tools/build.mjs` and the address in `src/js/card.js`.

## License

MIT. The Martian Mono typeface is under the SIL Open Font License, see `src/fonts/OFL.txt`.

An independent project, not affiliated with GitHub.
