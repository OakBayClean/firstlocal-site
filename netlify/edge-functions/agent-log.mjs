// Sends page-request logs to ChatFeatured Agent Analytics so it can show AI crawlers
// (GPTBot, ClaudeBot, PerplexityBot and others) reading the site.
// The key lives in the Netlify environment variable CHATFEATURED_INGEST_KEY, never in this repo.
// ChatFeatured keeps only AI agent traffic and drops everything else.
const STATIC = /\.(css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp4|webm|mp3|pdf|zip|xml|txt|json)$/i;
const AGENT = /bot|crawl|spider|slurp|gpt|chatgpt|oai-|claude|anthropic|perplexity|google-extended|googleother|bingpreview|bytespider|ccbot|amazonbot|applebot|meta-external|facebookexternalhit|diffbot|cohere|youbot|duckassist|mistral|ai2bot|timpibot|petalbot|phind|kagi|chatfeatured/i; // chatfeatured = their connection test

export default async (req, context) => {
  const res = await context.next();
  try {
    const key = Netlify.env.get("CHATFEATURED_INGEST_KEY");
    const ua = req.headers.get("user-agent") || "";
    const url = new URL(req.url);
    if (key && AGENT.test(ua) && !STATIC.test(url.pathname)) {
      context.waitUntil(fetch("https://ingest.chatfeatured.com/v1/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": key },
        body: JSON.stringify({
          host: url.host, method: req.method, pathname: url.pathname,
          query_params: url.search.replace(/^\?/, ""), status: res.status,
          ip: context.ip, userAgent: ua, referer: req.headers.get("referer") || "",
          timestamp: Date.now(),
        }),
      }).catch(() => {}));
    }
  } catch {}
  return res;
};

export const config = { path: "/*", excludedPath: ["/api/*", "/.netlify/*"] };
