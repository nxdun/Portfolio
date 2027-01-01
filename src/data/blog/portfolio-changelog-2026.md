---
title: Portfolio Changelog - 2026 Updates
author: nadzu
pubDatetime: 2026-05-21T11:21:39+05:30
modDatetime: 2026-12-04T12:30:00+05:30
slug: portfolio-changelog
featured: true
draft: false
tags:
  - Portfolio
  - Changelog
description: Changelog and updates for the portfolio interface.
---

## Future updates - Backlog

- _Loader Component and Skeleton Enhancement_

## v4.3.0 - 2027-01-01

- <a href="https://github.com/nxdun/Portfolio/pull/48" target="_blank" rel="noopener noreferrer"><code>#48</code></a> [feat(ci+blog)] Add OCI VM AI stack blog post, automate releases/prod/PR previews, and migrate deploy to `cf` CLI
  - Added blog post _"The $0 Autonomous AI Stack: 1 GB Free-Tier RAM, Free APIs, and Zero Open Ports"_ (`src/data/blog/locking-down-oci-vm-cloud-networking-myths.md`).
  - Automated CI/CD with `Makefile`-first workflows (Node `24.22.0`, actions `@v6`/`@v7`/`@v9`):
    - Added `prepare-release.yml` to parse `src/data/blog/portfolio-changelog-2026.md` (via `.github/scripts/parse-changelog.mjs`), enforce `package.json` version match, and create/update Draft GitHub Releases on `main`.
    - Added `prod-deploy.yaml` triggered on published GitHub Releases (or `workflow_dispatch` on `main`) with `main` ancestry check, version guard, `cf deploy --prebuilt --mode production`, and live smoke checks.
    - Added `preview-deploy.yaml` for exact `/preview` and `/delete preview` PR comments (gated by `AUTHORIZED_USERS`, non-fork check, exact `head.sha`, separate PR comments, and auto-cleanup on PR close).
    - Updated `ci.yml` with `make` targets, changelog parser validation, and Cloudflare dry-run deploy.
    - Removed legacy `manual-deploy.yml` after live verification.
  - Configured isolated Cloudflare preview infrastructure (`nuus-portfolio-preview` on `workers.dev` with `previewUrls: true` and dedicated `portfolio-db-preview` D1 database) and moved Pagefind indexing into an `astro:build:done` integration in `astro.config.ts`.
  - Updated `package.json` (`@astrojs/cloudflare` `15.0.1`, `astro` `7.5.8`, removed unused `concurrently`, direct `minimatch`, and `@typescript-eslint/parser`) and added overrides in `pnpm-workspace.yaml` (`css-what`, `domutils`, `minimatch`, `ws`, `@isaacs/nonrecursive-glob-match`, `vite`).

## v4.2.0 - 2026-12-04

- <a href="https://github.com/nxdun/Portfolio/pull/52" target="_blank" rel="noopener noreferrer"><code>#52</code></a> [chore(deps+seo)] Dependency audit fixes, CI hardening, OG metadata, and repo cleanup
  - Added `fflate` and `postcss-selector-parser` overrides in `pnpm-workspace.yaml` to resolve dependency audit findings, removed unused `concurrently` and direct `minimatch`, and moved build-only packages to `devDependencies`.
  - Hardened CI and deploy workflows with `pnpm install --frozen-lockfile`, `actions/checkout@v4`, Node `24.16.0`, and pnpm caching in `manual-deploy.yml`.
  - Enabled `export const prerender = true` on `/og.png` (`src/pages/og.png.ts`) for static prerendering on Cloudflare Workers.
  - Enhanced Open Graph metadata in `Layout.astro` and `PostDetails.astro` (`og:type`, `og:site_name`, `og:locale`, image dimensions/alt, `article:tag`) and added per-project title/description metadata in `src/pages/projects/[...slug].astro`.
  - Refreshed `public/nadzu-og.jpg` and `public/PageSpeed Insights.png` (plus updated PageSpeed links in `README.md`).
  - Removed obsolete Cloudflare Pages (`functions/api/v1/contributions.ts`, `public/_routes.json`), Docker (`Dockerfile`, `docker-compose.yml`), `ARCHITECTURE.md`, and stale `dist-pages` references.

- <a href="https://github.com/nxdun/Portfolio/pull/51" target="_blank" rel="noopener noreferrer"><code>#51</code></a> [feat(tools)] Remove AIO downloader and update dependencies
  - Removed `src/features/aio-downloader` and unregistered `aio` from the `/tools` catalog, registry, shared types, and page layout.
  - Updated `README.md` and `tool-query-params-2026.md` to reflect Base64 as the active tool.
  - Upgraded to `pnpm@12.25.1`, migrated `onlyBuiltDependencies` to `allowBuilds` and overrides into `pnpm-workspace.yaml`, updated CI Node/pnpm setup, and refreshed project dependencies.

## v4.1.2 - 2026-11-23

- <a href="https://github.com/nxdun/Portfolio/pull/50" target="_blank" rel="noopener noreferrer"><code>#50</code></a> [fix(ui)] Contrast improvements, dark mode default, and layout polish
  - Set default theme color scheme to `dark` across all entrypoints.
  - Fixed contact form submit button contrast by using solid ultraviolet (`#5c40e6`) with white text (6.3:1 contrast ratio across both themes).
  - Brightened dark mode `--accent` color to `#8e70f8` to achieve a 5.0:1 contrast ratio against `#16161a` (exceeding WCAG AA 4.5:1).
  - Fixed light theme text selection contrast by using solid accent background (`selection:bg-accent`) with white text (6.3:1 contrast ratio).
  - Added spacing around breadcrumb separators (`Home » Posts`).
  - Fixed missing whitespace in footer reCAPTCHA legal notice.
  - Kept "View Details" button direct-clickable on all project cards with separate expand toggle for overflowing cards.
  - Replaced empty `src=""` on image viewer with transparent SVG data URI to prevent redundant root document requests.

## v4.1.1 - 2026-11-10

- [chore(deps)] Update dependencies

## v4.1.0 - 2026-09-27

- [fix(rss)] Enable static prerendering for RSS feed
  - Set `prerender = true` in `rss.xml.ts` for static build output.

## v4.0.0 - 2026-09-13

- **Breaking change:** Migrated primary domain from `nadzu.me` to `nadzu.tech`. All canonical URLs, RSS feed, Open Graph metadata, and Cloudflare Workers routes updated accordingly. Old `.me` domain will no longer be the primary endpoint.
  - Updated `SITE.website` and `SITE.profile` in `src/config.ts`.
  - Updated Cloudflare Workers custom domain routes in `wrangler.jsonc`.
  - Updated `api.nadzu.me` backend reference to `api.nadzu.tech` in `.env.example`.
  - Updated all blog post URLs, project data links, and README references.
  - Updated GitHub issue template contact link.

## v3.1.0 - 2026-08-05

- <a href="https://github.com/nxdun/Portfolio/pull/44" target="_blank" rel="noopener noreferrer"><code>#44</code></a> [feat(cf)] Migrate contribution graph to Cloudflare KV + native Astro endpoint
  - **Breaking change:** Removed dependency on external Rust backend (`BACKEND_SERVER_URL`) for the GitHub contribution graph. Contribution data is now fetched from Cloudflare KV and served via a native Astro server endpoint at `/api/v1/contributions`.
  - Switched Astro output from `static` to `server` mode; all existing pages now opt-in to prerendering via `export const prerender = true` to retain CDN-edge static delivery.
  - Added `CONTRIBUTIONS_KV` KV namespace binding in `wrangler.jsonc` for both top-level and per-environment (preview, production) configurations.
  - Added GitHub Actions workflow (`refresh-contributions.yml`) that runs every 6 hours to fetch the latest contribution data from the GitHub GraphQL API and push it to Cloudflare KV.
  - Added CF Pages Functions fallback at `functions/api/v1/contributions.ts` alongside the Astro server endpoint.
  - Removed `crossorigin` attribute from the contributions preload link; dropped the preload hint entirely to prevent non-critical API fetch from competing with critical rendering resources and regressing FCP.
  - Set `run_worker_first: ["/api/*"]` in `wrangler.jsonc` so prerendered static assets are served directly from Cloudflare Assets without Worker overhead, restoring peak PageSpeed performance.
  - Improved `Cache-Control` headers on the contributions endpoint: added `stale-while-revalidate=7200` so CDN edges serve cached data while refreshing in the background.
  - Fixed contribution graph client script to allow empty base URL (relative fetch to same-origin), enabling the graph to function without an absolute backend URL.
  - Renamed the Worker from `nuus-portfolio` to `nuus-portfolio-production` to avoid name collisions across environments.

## v.3.0.0 - 2026-06-08

- <a href="https://github.com/nxdun/Portfolio/pull/38" target="_blank" rel="noopener noreferrer"><code>#38</code></a> [refactor(architecture)] Move domain code into src/features
  - Relocated domain-specific code into `src/features/*` with feature-first structure.
  - Split shared components into `core` and `ui`; added public feature entrypoints.
  - Moved AIO downloader, Base64, blog, projects, contact form, and contribution graph into feature modules.
  - Added `ARCHITECTURE.md` and updated `README.md`; removed obsolete layout leftovers.
  - Added ESLint rules to block deep imports into feature internals.
  - **Breaking change:** canonical downloader query key is now `?tool=aio`; old `?tool=ytdlp` links are not preserved.

- <a href="https://github.com/nxdun/Portfolio/pull/37" target="_blank" rel="noopener noreferrer"><code>#37</code></a> [feat(loader)] Replace animation prop with sweepCount and refine sweep behavior
  - Replaced boolean `animation` prop on `Loader` component with configurable `sweepCount` number.
  - Simplified spotlight logic to unconditionally hide on center, removing mobile/desktop branching.
  - Removed `grid-nebula-drift`, `spotlight-breathe`, and `icon-levitate` keyframes to reduce CSS complexity.
  - Set `initialColorScheme` default to `"dark"` in `theme.ts`.
  - Added new project entry "ChatBot IAAC" to `ProjectData.json`.
  - Added `ProjectData.schema.json`, `contributionGraph.schema.json`, and `schema.sql` schema docs to README.

- <a href="https://github.com/nxdun/Portfolio/pull/36" target="_blank" rel="noopener noreferrer"><code>#36</code></a> [fix(portfolio)] Fix env usage, raw post view, and hardcoded metadata
  - Fixed `BACKEND_SERVER_URL` usage by switching from `import.meta.env` to `astro:env/server`.
  - Fixed off-by-one error in next post calculation within PostDetails layout.
  - Added raw Markdown view endpoint for blog posts with path traversal protection.
  - Refactored hardcoded email, author, and GitHub username into `SITE` config.
  - Updated blog post `pubDatetime` values to include `+05:30` timezone offset.

## v.2.7.1 - 2026-05-18

- <a href="https://github.com/nxdun/Portfolio/pull/35" target="_blank" rel="noopener noreferrer"><code>#35</code></a> [docs(changelog)] Add PR #35 to v2.7.1 release notes
- Updated dependencies, documentation, and release notes.
- Added RAW Markdown support for post content; included a "View Raw" button.
- Moved reusable hardcoded values to the configuration for better maintainability.
- Bug fix: Off-by-one error in next post calculation.
- Bug fix: `package.json` has an invalid `name` field.
- Bug fix: Inconsistency between `import.meta.env` and `astro:env`.

- <a href="https://github.com/nxdun/Portfolio/pull/34" target="_blank" rel="noopener noreferrer"><code>#34</code></a> [chore(deps)] Update dependencies and refine homepage copy
  - Updated dependencies: `@astrojs/cloudflare`, `astro`, `tailwindcss`, `wrangler`, and `@typescript-eslint/parser`.
  - Rewritten Wording in homepage.

- <a href="https://github.com/nxdun/Portfolio/pull/33" target="_blank" rel="noopener noreferrer"><code>`#33`</code></a> [Blog] Enhance Blogger UX and Add New Post
  - Added a new blog post about Rust Docker zstd builder and multi-platform builds.
  - Improved the overall UX of the blog section, including better Code block styling and readability enhancements.

## v.2.7.0 - 2026-05-03

- <a href="https://github.com/nxdun/Portfolio/pull/32" target="_blank" rel="noopener noreferrer"><code>#32</code></a> [refactor(env)] Secure environment variables and optimize graph
  - Fixed contact form bug related to site-key self-validation; now it works as expected.
  - Refactored environment variable management for improved security and maintainability.
  - Updated Landing page wording.

- <a href="https://github.com/nxdun/Portfolio/pull/31" target="_blank" rel="noopener noreferrer"><code>#31</code></a> [feat(ui)] Add GitHub contribution graph to hero section
  - New domain replication: [nadun.eu.cc](https://nadun.eu.cc) — development builds available for testing and preview.
  - Add real-time GitHub contribution graph to the hero section, showcasing recent activity and contributions.
  - Updated social links design for better visibility.
  - Updated project data schema.
  - Updated dependencies.
  - Zod email validation fix in contact form.
  - Apply read-before-write (anti-thrashing) pattern.
  - Project card path-based routing for better SEO and quicker navigation.

## v.2.6.0 - 2026-04-23

- <a href="https://github.com/nxdun/Portfolio/pull/30" target="_blank" rel="noopener noreferrer"><code>#30</code></a> [docs] Expand README and add toolkit query parameter guide
- Revised README for clearer organization
- Fixed missing trim in Zod form fields
- Updated Tools Query Blog Post: added links in the tools section Additional Discoverability.

- <a href="https://github.com/nxdun/Portfolio/pull/29" target="_blank" rel="noopener noreferrer"><code>#29</code></a> [feat] Add contact form with D1-backed message handling
  - New contact form with fields for name, email, and message.
  - Added SQL schema for storing contact form.
  - Integrated Cloudflare D1 database with Astro V6.

- <a href="https://github.com/nxdun/Portfolio/pull/28" target="_blank" rel="noopener noreferrer"><code>#28</code></a> [build(ci)] migrate manual deploy workflow to Cloudflare Workers environments
  - Manual CD Trigger Workflow - Automated with My Agentic System with MCP, Agent Will Trigger CD Workflow on demand via API call to GitHub Actions API.
  - Added ImageViewr to zoom in/out of project screenshots in the Projects section. beter UX.
  - Minor Deps Update Chore, Including Wrangler TO support the latest Astro features.

## v2.5.0 - 2026-04-12

- <a href="https://github.com/nxdun/Portfolio/pull/26" target="_blank" rel="noopener noreferrer"><code>#26</code></a> [chore] Expand README docs,Icons, add ProjectData schema
  - Added a new ProjectData schema to standardize project entries.
  - Projects/Featured Projects UI update, New Custom Dot Based BG with intergrated Skeleton/loader.
- <a href="https://github.com/nxdun/Portfolio/pull/27" target="_blank" rel="noopener noreferrer"><code>#27</code></a> [feat] Add contact form with D1-backed message handling
  - New contact form with fields for name, email, and message.
  - Added SQL schema for storing contact form.
  - Integrated D1 database with Astro V6 for storing contact form submissions securely.

## v2.4.1 - 2026-04-03

- <a href="https://github.com/nxdun/Portfolio/pull/25" target="_blank" rel="noopener noreferrer"><code>#25</code></a> [chore(deps)] Bump dependencies, expand README docs, fix CI variable
  - Bumped related lockfile resolutions to latest versions.
  - Updated Projects section with Rigid Schema and added new project entries.
  - Added full repository directory tree under `### File Structure` in README..

## v2.4.0 - 2026-03-27

- <a href="https://github.com/nxdun/Portfolio/pull/24" target="_blank" rel="noopener noreferrer"><code>#24</code></a> [feat(tools)] Improve downloader experience and expand supported platforms
  - Upgraded the downloader from YouTube-only to a broader AIO downloader experience with support for many platforms.
  - Added live download progress updates for clearer feedback while files are being prepared.
  - Added a supported sites browser so users can quickly check which platforms are available.
  - Updated downloader messaging and interface for a smoother, more user-friendly flow.
  - Refined related UI details and refreshed project dependencies.

<a name="v2.3.4"></a>

## v2.3.4 - 2026-03-20

- <a href="https://github.com/nxdun/Portfolio/pull/23" target="_blank" rel="noopener noreferrer"><code>#23</code></a> [docs] Update changelog with minor patch dependency security release
- pnpm overrides to force patched transitive versions.
- <a href="https://github.com/nxdun/Portfolio/pull/20" target="_blank" rel="noopener noreferrer">(#20)</a> Add v0.1.2 rust changelog entry with infra changes and CORS enhancements
- <a href="https://github.com/nxdun/Portfolio/pull/21" target="_blank" rel="noopener noreferrer">(#21)</a> Remodified README with new changelog and updated dependencies.

<a name="v2.3.3"></a>

## v2.3.3 - 2026-03-11

- <a href="https://github.com/nxdun/Portfolio/pull/20" target="_blank" rel="noopener noreferrer"><code>#20</code></a>[fix(tools)]: resolve workbench init failure on navigation and delayed DOM hydration
  - Fixed Reported Issue <a href="https://github.com/nxdun/Portfolio/issues/19" target="_blank" rel="noopener noreferrer">(#19)</a>

<a name="v2.3.2"></a>

## v2.3.2 - 2026-02-26

- <a href="https://github.com/nxdun/Portfolio/pull/18" target="_blank" rel="noopener noreferrer"><code>#18</code></a> [feat] Add YouTube downloader tool with reCAPTCHA integration
  - Added a YouTube Downloader tool that allows users to download YouTube videos and shorts in avilable mp4 format.
  - Refactored tool architecture for more modular and maintainable codebase, including speed and performance improvements.
  - Recaptcha integration for security and abuse prevention.
  - Base64 Tool Reworked
  - Updated Astro Dependency.

<a name="2.3.1"></a>

## v2.3.1 - 2026-02-21

- <a href="https://github.com/nxdun/Portfolio/pull/17" target="_blank" rel="noopener noreferrer"><code>#17</code></a> <a href="https://github.com/nxdun/Portfolio/pull/18" target="_blank" rel="noopener noreferrer"><code>#18</code></a> [feat] Redesign Base64 tool and integrate as workspace default
  - Redesigned the Base64 tool with a new user interface for improved usability and aesthetics.
  - Updated Dependancies
  - Bug fixes and performance improvements in the Base64 tool.

<a name="v2.3.0"></a>

## v2.3.0 - 2026-02-20

- <a href="https://github.com/nxdun/Portfolio/pull/16" target="_blank" rel="noopener noreferrer"><code>#16</code></a> [Feature] Implemented Logic For Developer Tool Functionality
  - Added tools page - Mobile Responsive, Modular, Response System For Fast Tool Development
  - Added tool - Base64 encoder/decoder - Encode and decode Base64 strings for data handling
  - Implemented Quick tool Execution Mechanism via URL query parameters - Execute tools directly through URL query parameters for faster access
  - Minor UI enhancements - Improved user interface for better usability and aesthetics

<a name="v2.2.2"></a>

## v2.2.2 - 2026-02-20

- <a href="https://github.com/nxdun/Portfolio/pull/15" target="_blank" rel="noopener noreferrer"><code>#15</code></a> [BugFix] Fixed issues with the Base64 tool and improved error handling
  - Resolved bugs in Astro lifecycle.
  - fixed hero animation bug.

## v2.2.1 - 2026-02-17

- <a href="https://github.com/nxdun/Portfolio/pull/14" target="_blank" rel="noopener noreferrer"><code>#14</code></a> [Chore] Migrate to new Prototype
  - Migrated to the new prototype, which is more stable and feature-rich, ensuring a smooth transition with old portfolio

<a name="v2.2.0"></a>

## v2.2.0 - 2026-02-13

- <a href="https://github.com/nxdun/Portfolio/pull/13" target="_blank" rel="noopener noreferrer"><code>#13</code></a> [Feature] Added Projects section, enhanced tooling, and deployment optimizations
  - Added Projects section - Showcasing my latest work and collaborations
  - Updated Makefile - Advanced Makefile with parallel execution and interoperability with more commands
  - Added a unique, specialized changelog blog - Featured this. added upto-date changelog for users.
  - Optimized deployment - Highly chunked CSS enhanced build script.

<a name="v2.1.0"></a>

## v2.1.0 - 2026-02-04

- <a href="https://github.com/nxdun/Portfolio/pull/12" target="_blank" rel="noopener noreferrer"><code>#12</code></a> [Transition] Implemented a banner on the nadzu.me domain to announce the retirement of the prototype.
  - Deployed a preview version of the prototype at <a href="https://prototype.nadzu.me" target="_blank" rel="noopener noreferrer">prototype.nadzu.me</a>, integrated with the banner for user notification.
- <a href="https://github.com/nxdun/Portfolio/pull/11" target="_blank" rel="noopener noreferrer"><code>#11</code></a> [Feature] Port to Astro + Add Blogger + Cloudflare Pages Deploy
  - Implemented blog system - Added a prototype blog system to share updates and insights
  - Added CI pipeline - Implemented CI pipeline for automated testing and deployment
  - Updated dependencies - Updated all dependencies to their latest versions for improved security and performance
  - Added Makefile - Simplified development and deployment processes with a Makefile
  - CODEOWNERS update - New CODEOWNERS file to manage code ownership and review processes
  - About page update - Updated the about page with new information.

<a name="v2.0.0"></a>

## v2.0.0 - 2026-02-01

- <a href="https://github.com/nxdun/Portfolio/pull/11" target="_blank" rel="noopener noreferrer"><code>#11</code></a> [Feature] Port to Astro + Add Blogger + Cloudflare Pages Deploy
  - Migrated to pnpm package manager - Excellent installation speed and better monorepo support
  - Added Theme Switcher - Allow users to switch between light and dark themes for better accessibility and user experience
  - Migrated to Astro framework - Reason: better SEO and performance
  - Migrated to TypeScript - Better type safety and developer experience
  - Removed 3D model and background - Due to performance issues and lack of relevance to the portfolio's focus
  - Removed AI chatbot - Due to lack of user engagement and relevance to the portfolio's focus.

<a name="v1.3.0"></a>

## v1.3.0 - 2024-09-01

- <a href="https://github.com/nxdun/Portfolio/pull/10" target="_blank" rel="noopener noreferrer"><code>#10</code></a> [BugFix] UPDATED deps and FIXED emailjs bug
- <a href="https://github.com/nxdun/Portfolio/pull/8" target="_blank" rel="noopener noreferrer"><code>#8</code></a> Deployment fix

<a name="v1.2.0"></a>

## v1.2.0 - 2024-08-01

- <a href="https://github.com/nxdun/Portfolio/pull/7" target="_blank" rel="noopener noreferrer"><code>#7</code></a> Bug fix in Google Analytics

<a name="v1.1.0"></a>

## v1.1.0 - 2024-07-20

- <a href="https://github.com/nxdun/Portfolio/pull/6" target="_blank" rel="noopener noreferrer"><code>#6</code></a> [SEO] Added Google Tag Manager enhancement

<a name="v1.0.0"></a>

## v1.0.0 - 2024-01-01

- <a href="https://github.com/nxdun/Portfolio/pull/5" target="_blank" rel="noopener noreferrer"><code>#5</code></a> Chore: Changed base model from llama3 to openai/gpt-oss-120b
- Old portfolio - Initial release
- Used Vite with JavaScript
- Implemented a Tailwind CSS design
- Added Heroku deployment
- Added a 3D model
- Added 3D Background
- Added an AI chatbot

## Closed / Experimental PRs

- <a href="https://github.com/nxdun/Portfolio/pull/9" target="_blank" rel="noopener noreferrer"><code>#9</code></a> Update dependencies to latest versions with migration for ESLint 9, Tailwind CSS 4, React 19, and Vite 7 (Closed) - ~~AI agent broke the entire codebase~~
- <a href="https://github.com/nxdun/Portfolio/pull/3" target="_blank" rel="noopener noreferrer"><code>#3</code></a> PR: Breaking Changes (Closed) - ~~UNSTABLE~~
- <a href="https://github.com/nxdun/Portfolio/pull/2" target="_blank" rel="noopener noreferrer"><code>#2</code></a> Experimental-branch (Closed) - ~~Useless Functionality~~
- <a href="https://github.com/nxdun/Portfolio/pull/1" target="_blank" rel="noopener noreferrer"><code>#1</code></a> PR: Experimental branch (Closed) - ~~Dependency update made it non-future-proof~~
