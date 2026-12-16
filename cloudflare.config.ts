import { bindings, defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

/**
 * Wrangler environments are selected through ctx.mode and the cf --mode flag.
 * @see https://developers.cloudflare.com/workers/wrangler/environments/
 */

export default defineConfig((ctx) => {
	switch (ctx.mode) {
		case "preview": {
			return {
				worker: {
					name: "nuus-portfolio-preview",
					compatibilityDate: "2026-02-05",
					compatibilityFlags: [
						"nodejs_compat",
						"global_fetch_strictly_public",
					],
					entrypoint: "@astrojs/cloudflare/entrypoints/server",
					workersDev: false,
					observability: {
						enabled: true,
					},
					assets: {
						runWorkerFirst: [
							"/api/*",
						],
					},
					domains: [
						"nadzu.tech",
						"www.nadzu.tech",
						"nadun.eu.cc",
					],
					env: {
						ASTRO_TELEMETRY_DISABLED: bindings.text("true"),
						NODE_ENV: bindings.text("development"),
						CONTRIBUTIONS_KV: bindings.kv({
							id: "649ca44ca248451881b1169612035c76",
						}),
						ASSETS: bindings.assets(),
					},
				},
			};
		}
		case "production": {
			return {
				worker: {
					name: "nuus-portfolio-production",
					compatibilityDate: "2026-02-05",
					compatibilityFlags: [
						"nodejs_compat",
						"global_fetch_strictly_public",
					],
					entrypoint: "@astrojs/cloudflare/entrypoints/server",
					workersDev: false,
					observability: {
						enabled: true,
					},
					assets: {
						runWorkerFirst: [
							"/api/*",
						],
					},
					domains: [
						"nadzu.tech",
						"www.nadzu.tech",
						"nadun.eu.cc",
					],
					env: {
						ASTRO_TELEMETRY_DISABLED: bindings.text("true"),
						NODE_ENV: bindings.text("production"),
						portfolio_db: bindings.d1({
							name: "portfolio-db",
							id: "8aa69ba1-1199-49d8-ad8c-2369631b0ed4",
						}),
						CONTRIBUTIONS_KV: bindings.kv({
							id: "649ca44ca248451881b1169612035c76",
						}),
						ASSETS: bindings.assets(),
					},
				},
			};
		}
		default: {
			return {
				worker: {
					name: "nuus-portfolio",
					compatibilityDate: "2026-02-05",
					compatibilityFlags: [
						"nodejs_compat",
						"global_fetch_strictly_public",
					],
					entrypoint: "@astrojs/cloudflare/entrypoints/server",
					workersDev: false,
					observability: {
						enabled: true,
					},
					assets: {
						runWorkerFirst: [
							"/api/*",
						],
					},
					domains: [
						"nadzu.tech",
						"www.nadzu.tech",
						"nadun.eu.cc",
					],
					env: {
						CONTRIBUTIONS_KV: bindings.kv({
							id: "649ca44ca248451881b1169612035c76",
						}),
						ASSETS: bindings.assets(),
					},
				},
			};
		}
	}
});
