import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, envField, fontProviders } from "astro/config";
import type { AstroIntegration } from "astro";
import { unified } from "@astrojs/markdown-remark";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import remarkToc from "remark-toc";
import remarkCollapse from "remark-collapse";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { SITE } from "./src/config";
import cloudflare from "@astrojs/cloudflare";

process.env.ASTRO_TELEMETRY_DISABLED = "1";

function pagefindIntegration(): AstroIntegration {
  return {
    name: "pagefind-index",
    hooks: {
      "astro:build:done": () => {
        const assetsDir = path.resolve(
          ".cloudflare/output/v1/workers/default/assets"
        );
        if (!fs.existsSync(assetsDir)) return;
        const bin = path.resolve("node_modules/pagefind/lib/runner/bin.cjs");
        execFileSync(process.execPath, [bin, "--site", assetsDir], {
          stdio: "inherit",
        });
        const generatedDir = path.join(assetsDir, "pagefind");
        const publicDir = path.resolve("public/pagefind");
        if (fs.existsSync(generatedDir)) {
          fs.rmSync(publicDir, { recursive: true, force: true });
          fs.cpSync(generatedDir, publicDir, { recursive: true });
        }
      },
    },
  };
}

// core from: https://astro.build/config
export default defineConfig({
  site: SITE.website,

  integrations: [
    sitemap({
      filter: page => SITE.showArchives || !page.endsWith("/archives"),
    }),
    pagefindIntegration(),
  ],

  markdown: {
    processor: unified({
      remarkPlugins: [
        remarkToc,
        [remarkCollapse, { test: "Table of contents" }],
      ],
    }),
    shikiConfig: {
      // visit me https://shiki.style/themes
      // for code blocks and diff syntax highlighting
      themes: { light: "github-light", dark: "vitesse-dark" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },

  vite: {
    // eslint-disable-next-line
    // @ts-ignore
    plugins: [tailwindcss()],
    build: {
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks: undefined,
        },
      },
    },
  },

  build: {
    inlineStylesheets: "always",
  },

  image: {
    responsiveStyles: true,
    layout: "constrained",
  },

  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
      RECAPTCHA_SITE_KEY: envField.string({
        access: "secret",
        context: "server",
        optional: true,
      }),
      BACKEND_SERVER_URL: envField.string({
        access: "secret",
        context: "server",
        optional: true,
      }),
    },
  },

  fonts: [
    {
      name: "Google Sans Code",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [300, 400, 500, 600, 700],
      styles: ["normal", "italic"],
    },
  ],

  output: "server",

  adapter: cloudflare({
    prerenderEnvironment: "node",
  }),
});
