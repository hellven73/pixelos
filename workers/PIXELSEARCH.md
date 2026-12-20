# PixelSearch results

With the default empty endpoint in public/pixelsearch-config.json, Pixel GX searches Wikipedia, Hacker News's Algolia index and DuckDuckGo Instant Answers directly in the browser. The results cover these sources, not the whole web. No API key is required for this mode. Availability depends on the public APIs and the browser's network access.

Results identify their source. PixelOS apps and supported integrations open inside PixelOS. Unsupported addresses show the existing unavailable screen. No external browser mode or search relay is used for free search.

The existing optional provider adapter remains unchanged. If an approved HTTPS endpoint is configured, PixelSearch uses that endpoint for result searches. Keep credentials on the server and never commit them to GitHub Pages.
