// ChatFeatured Agent Analytics for firstlocal.club: reports visits from AI crawlers (ChatGPT, Claude, Perplexity and others).
// Based on ChatFeatured's own Netlify Edge Function. Everyday visitors are never reported.
// The key is in the Netlify environment variable CHATFEATURED_INGEST_KEY, never in this repo.
const crawlers = [
  "chatgpt-user", "chatgpt agent", "claude-searchbot", "claude-user", "claudebot", "gptbot", "oai-searchbot",
  "perplexitybot", "perplexity-user", "googlebot-image", "googlebot-video", "googlebot", "google-cloudvertexbot",
  "bingbot", "amazonbot", "applebot", "bytespider", "ccbot", "duckassistbot", "facebookbot", "facebookexternalhit",
  "meta-externalagent", "meta-externalfetcher", "mistralai-user", "petalbot", "archive.org_bot", "anchor browser",
  "novellum ai crawl", "proratainc", "timpibot", "bravebot", "cloudflare-ai-search", "direqt anomura", "klaviyoaibot",
  "yandexbot", "zumbot", "potions", "big sur ai", "googleother", "gigabot", "duckduckbot", "henry shopping agent",
  "browserbase", "amazon buy for me", "amazon-kendra-", "amazon contxbot", "apifywebsitecontentcrawler",
  "amazon bedrock agentcore browser", "agi agent", "devin", "ryebot", "nekuda payment executor", "grokagent", "grokbot",
  "xai-grok", "grok-deepsearch", "google-agent", "google-gemininotebook", "google-notebooklm", "amzn-searchbot",
  "amzn-user", "meta-webindexer", "mistralai-index", "kimibot", "youbot", "linkupbot", "shapbot", "kagibot",
];

export default async function (request, context) {
  if (!context.deploy.published || context.deploy.context !== "production") return;
  const key = Netlify.env.get("CHATFEATURED_INGEST_KEY");
  if (!key) return;
  const url = new URL(request.url);
  const test = url.searchParams.get("cf_crawler_test"); // ChatFeatured's "Test connection" button
  const ua = request.headers.get("user-agent") || "";
  const lower = ua.toLowerCase();
  url.search = "";
  if (test && /^[a-f0-9]{32}$/.test(test)) {
    url.searchParams.set("cf_crawler_test", test);
  } else if (!crawlers.some((pattern) => lower.includes(pattern))) return;

  const start = Date.now();
  const response = await context.next({ sendConditionalRequest: true });
  context.waitUntil(fetch("https://ingest.chatfeatured.com/v1/logs/netlify-edge", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({
      log_type: "traffic", timestamp: new Date(start).toISOString(),
      site_id: context.site.id, request_id: context.requestId,
      method: request.method, url: url.href, user_agent: ua,
      client_ip: test ? "" : context.ip, status_code: response.status,
      duration: Date.now() - start,
    }),
  }).catch(() => {}));
  return response;
}

export const config = {
  path: "/*",
  excludedPath: ["/*.png", "/*.jpg", "/*.jpeg", "/*.gif", "/*.svg", "/*.webp", "/*.avif", "/*.ico", "/*.mp4", "/*.webm",
    "/*.mp3", "/*.wav", "/*.ogg", "/*.css", "/*.js", "/*.mjs", "/*.map", "/*.woff", "/*.woff2", "/*.ttf", "/*.eot"],
  onError: "bypass",
};
