# PixelSearch web results

The browser reads public/pixelsearch-config.json. It is intentionally blank until a real provider endpoint is approved and deployed. No key is ever shipped to GitHub Pages.

The optional workers/pixelsearch-api.mjs adapter uses Brave's official web search API with strict SafeSearch, a fixed upstream, a 600-request monthly global cap backed by a Durable Object, and CORS limited to the PixelOS origin. It does not retrieve arbitrary web pages, proxy content, or override embedding rules.

An account owner must approve provider terms and any billing before configuring this service. Do not enable payment automatically. The provider's free credits and plan terms may change. Verify the requested plan and enforce billing controls before deployment. Configure the secret BRAVE_SEARCH_API_KEY and the SEARCH_QUOTA Durable Object if approved. Set the configuration endpoint to the deployed HTTPS /search endpoint. The config contains an endpoint only, never a secret.

Web search results route through the same PixelOS app allowlist and unsupported-page handling as direct addresses. PixelSearch is not a standalone browser engine.