import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_CHANGELOG = "src/data/blog/portfolio-changelog-2027.md";
const RELEASE_HEADING_RE =
  /^##\s+v\.?(\d+\.\d+\.\d+)\s*-\s*(\d{4}-\d{2}-\d{2})\s*$/;
const ANCHOR_ONLY_RE = /^\s*<a\s+name="[^"]*"\s*><\/a>\s*$/;
const HTML_CODE_LINK_RE =
  /<a\s+href="([^"]+)"[^>]*>\s*<code>\s*`?(#\d+)`?\s*<\/code>\s*<\/a>/gi;
const HTML_TEXT_LINK_RE = /<a\s+href="([^"]+)"[^>]*>\s*([^<]+?)\s*<\/a>/gi;

function stripFrontmatter(markdown) {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
}

function normalizeBody(rawLines) {
  const lines = [...rawLines];

  // Drop trailing anchor lines that belong to the following heading.
  while (
    lines.length > 0 &&
    (lines.at(-1).trim() === "" || ANCHOR_ONLY_RE.test(lines.at(-1)))
  ) {
    lines.pop();
  }
  while (
    lines.length > 0 &&
    (lines[0].trim() === "" || ANCHOR_ONLY_RE.test(lines[0]))
  ) {
    lines.shift();
  }

  return lines
    .filter(line => !ANCHOR_ONLY_RE.test(line))
    .join("\n")
    .replace(HTML_CODE_LINK_RE, "[$2]($1)")
    .replace(HTML_TEXT_LINK_RE, "[$2]($1)")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseChangelog(markdown) {
  const content = stripFrontmatter(markdown);
  const lines = content.split(/\r?\n/);
  const releases = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const body = normalizeBody(current.lines);
    const prSet = new Set();
    const prMatches = body.matchAll(/pull\/(\d+)/g);
    for (const match of prMatches) {
      prSet.add(Number.parseInt(match[1], 10));
    }
    releases.push({
      version: current.version,
      tag: `v${current.version}`,
      date: current.date,
      title: `v${current.version} — ${current.date}`,
      body,
      prs: [...prSet].sort((a, b) => a - b),
    });
    current = null;
  };

  for (const line of lines) {
    const match = line.match(RELEASE_HEADING_RE);
    if (match) {
      flush();
      current = {
        version: match[1],
        date: match[2],
        lines: [],
      };
      continue;
    }

    if (/^##\s+/.test(line)) {
      flush();
      continue;
    }

    if (current) {
      current.lines.push(line);
    }
  }

  flush();
  return releases;
}

export function loadReleases(filePath = DEFAULT_CHANGELOG) {
  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Changelog file not found: ${absolutePath}`);
  }
  const raw = fs.readFileSync(absolutePath, "utf8");
  const releases = parseChangelog(raw);
  if (releases.length === 0) {
    throw new Error(`No release headings found in ${filePath}`);
  }
  return releases;
}

function parseArgs(argv) {
  const options = {
    file: DEFAULT_CHANGELOG,
    version: null,
    all: false,
    out: null,
    checkPackage: false,
    format: "json",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--file") {
      options.file = argv[++i];
    } else if (arg === "--version") {
      options.version = argv[++i];
    } else if (arg === "--all") {
      options.all = true;
    } else if (arg === "--out") {
      options.out = argv[++i];
    } else if (arg === "--check-package") {
      options.checkPackage = true;
    } else if (arg === "--format") {
      options.format = argv[++i];
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const releases = loadReleases(options.file);

  if (options.all) {
    process.stdout.write(`${JSON.stringify(releases, null, 2)}\n`);
    return;
  }

  let selected = releases[0];
  if (options.version) {
    const normalized = options.version.replace(/^v\.?/, "");
    selected = releases.find(entry => entry.version === normalized);
    if (!selected) {
      throw new Error(
        `Version v${normalized} not found in ${options.file}. Available: ${releases
          .map(r => r.tag)
          .slice(0, 10)
          .join(", ")}`
      );
    }
  }

  if (!selected.body) {
    throw new Error(`Release notes body is empty for ${selected.tag}`);
  }

  if (options.checkPackage) {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve("package.json"), "utf8")
    );
    const pkgTag = `v${pkg.version}`;
    if (pkgTag !== selected.tag) {
      throw new Error(
        `Version mismatch: package.json is ${pkgTag}, changelog entry is ${selected.tag}`
      );
    }
  }

  if (options.out) {
    const outPath = path.resolve(options.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const content = `> Released: ${selected.date}\n\n${selected.body}\n`;
    fs.writeFileSync(outPath, content, "utf8");
  }

  if (options.format === "text") {
    process.stdout.write(`${selected.title}\n\n${selected.body}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(selected, null, 2)}\n`);
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    main();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exit(1);
  }
}
