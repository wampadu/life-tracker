# Private Gemini insights worker

This separate Worker leaves the existing Workspace API untouched. No credentials in this public repository. Deploy in the existing wendyampadu Cloudflare account with Wrangler from this directory: `npx wrangler deploy`. Add the encrypted secret `GEMINI_API_KEY` in the Worker dashboard or with `npx wrangler secret put GEMINI_API_KEY`. Set `GEMINI_MODEL` as an environment variable or secret to a currently supported Gemini text model with generateContent/JSON output. Verify the model against the key's available model list. The frontend expects https://life-tracker-insights.wendyampadu.workers.dev/insights.

The Worker requires an existing valid PowerNet bearer session, verifies it through the existing tracker API, rejects other origins, limits payload sizes and requests, and makes one Gemini call per report. Do not enable request-body logging. It does not persist the logs or API responses. The browser caches up to 24 reports locally, grouped by hashed session and period; changes are refreshed after a 15-minute cooldown while viewing Insights. The user may disable automatic AI insights or exclude journal/time-tracker text in Settings. Google API data-use terms apply; verify the appropriate plan before sending personal records.

Cloudflare Git deployment: use the main branch and `npx wrangler deploy --config ai-insights-worker/wrangler.toml` from the repository root. The configured model is Gemini 3.5 Flash-Lite; dashboard secrets are preserved.

Deployment uses the restricted Cloudflare GitHub integration for this repository.
