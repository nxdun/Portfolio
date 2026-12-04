<div align="center">
  <img src="./public/favicon.svg" alt="Portfolio Logo" width="130" />
  <h1><code>~/nadzu.tech</code></h1>
  <p><em>Fast by default. Useful by design.</em></p>

[![Old Release](https://img.shields.io/badge/Old%20Release-grey.svg)](https://github.com/nxdun/Portfolio/tree/release/1.0.0) [![Changelog](https://img.shields.io/badge/Changelog-grey.svg)](https://nadzu.tech/posts/portfolio-changelog-2026) [![Backend Repo Rust](https://img.shields.io/badge/Backend%20Repo-Rust-orange.svg)](https://github.com/nxdun/rust-codebase)

</div>

---

> [!TIP]
> Backup Domain (Development/Preview Builds): [nadun.eu.cc](https://nadun.eu.cc)

# Features

<div align="center">
  <p><strong>Achieves a perfect PageSpeed scores (100/100).</strong></p>
  <p>
    <a href="https://pagespeed.web.dev/analysis/https-nadzu-tech/f81kzn1vixv0rjnka6oh4y?form_factor=mobile">Mobile score</a> ·
    <a href="https://pagespeed.web.dev/analysis/https-nadzu-tech/f81kzn1vixv0rjnka6oh4y?form_factor=desktop">Desktop score</a>
  </p>
  <img src="./public/PageSpeed%20Insights.png" alt="PageSpeed Insights" style="max-width: 100%; height: auto; display: block; margin: 1rem 0;" />
</div>

A personal site that doubles as a blog platform and Additional Awesome tools. Built fast. Kept useful.

- Real-Time GitHub Contribution Graph (GitHub API) + Custom UI
- Search powered by Pagefind (100% client-side, no external dependencies)
- Blog System (Markdown-based, Syntax Highlighting, Tags, Featured Posts)
- Toolkit (Base64 Encoder/Decoder)
- Contact Form (Serverless form handling via Cloudflare Workers + Cloudflare D1 SQLite)
- Projects Showcase (Shareable project links, images, URLs, tags, and descriptions all managed via JSON)

- Auto-generated Open Graph images for each post and site-wide
- Backend services provided by [nxdun/rust-codebase](https://github.com/nxdun/rust-codebase) (Live)
- Blog archive
- RSS feed [`/rss.xml`](https://nadzu.tech/rss.xml) (used for live post automation [`nxdun/nxdun`](https://github.com/nxdun/nxdun))
- Theme toggle
- Interconnected background loader/skeleton with hover effects

- CI pipelines for linting, formatting, and building
- CD pipelines for deploying to Cloudflare Workers

## Toolkit

Quickly launch browser tools directly via URL query parameters — no install or sign-in required.

| Tool   | URL                                                            | Description                                        |
| ------ | -------------------------------------------------------------- | -------------------------------------------------- |
| Base64 | [`/tools/?tool=base64`](https://nadzu.tech/tools/?tool=base64) | Offline Base64 encoder and decoder with a clean UI |

---

# Development

See [AGENTS.md](./AGENTS.md) for the repository layout and architecture conventions.

## Tech Stack

<div align="center">

| Layer      | Choice                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | [Astro](https://astro.build/) + [pnpm](https://pnpm.io/)                                                                                                                               |
| Language   | [TypeScript](https://www.typescriptlang.org/)                                                                                                                                          |
| Styling    | [TailwindCSS](https://tailwindcss.com/)                                                                                                                                                |
| Search     | [Pagefind](https://pagefind.app/)                                                                                                                                                      |
| Icons      | [Icones](https://icones.js.org/)                                                                                                                                                       |
| Formatting | [Prettier](https://prettier.io/)                                                                                                                                                       |
| Linting    | [ESLint](https://eslint.org)                                                                                                                                                           |
| Deployment | [Cloudflare Workers](https://workers.cloudflare.com/), [Cloudflare KV](https://developers.cloudflare.com/kv/), [Cloudflare D1](https://developers.cloudflare.com/d1/) (`portfolio_db`) |

</div>

## Schemas

- [`contributionGraph.schema.json`](src/features/contribution-graph/data/contributionGraph.schema.json) - JSON schema for GitHub contribution data.
- [`schema.sql`](src/features/contact-form/data/schema.sql) - SQL Schema for contact form submissions.
- [`ProjectData.schema.json`](src/features/projects/data/ProjectData.schema.json) - JSON schema for project showcase entries.

## Running Locally

Requires make. Install it first, then use make help to see all commands.

```bash
# macOS
brew install make

# Windows
choco install make
```

Once make is available:

```bash
make install   # install dependencies via pnpm
make dev       # start local dev server
make build     # production build
make preview   # preview the production build locally
```

<details>
<summary>All available Make targets</summary>

| Target         | Alias | Description                                       |
| -------------- | ----- | ------------------------------------------------- |
| `install`      | `i`   | Install dependencies via pnpm                     |
| `dev`          |       | Start dev server                                  |
| `build`        |       | Production build                                  |
| `preview`      |       | Preview the built output                          |
| `check`        | `c`   | Run lint and format-check in parallel             |
| `format`       | `f`   | Format code via Prettier                          |
| `format-check` |       | Check formatting without writing                  |
| `lint`         |       | Lint via ESLint                                   |
| `sync`         |       | Sync Astro types                                  |
| `deploy`       |       | Deploy to Cloudflare (requires `production=true`) |
| `d-p`          |       | Deploy to Cloudflare preview branch               |
| `clean`        |       | Remove dist, node_modules, and build artifacts    |

</details>

## Environment Variables

Copy .env.example to .env and fill in the values.

```bash
cp .env.example .env
```

---

## Notes

- Disable Cloudflare Rocket Loader. It interferes with scripts.
- Commitizen is used for consistent commit messages.

---

## License

[MIT](./LICENSE)
