# Crawlers and platforms

Checked against each company's own documentation on 6 Dec 2026. Re-check before changing `robots.txt`; this changes often.

## Who crawls what

| Platform | Robots token | What it does | Runs JavaScript |
|---|---|---|---|
| Google Search, AI Overviews, AI Mode | `Googlebot` | One crawler for all three | Yes (evergreen Chromium) |
| Google (other AI products) | `Google-Extended` | A control token, not a crawler: limits training and grounding outside Search. Does not affect Search, AI Overviews or AI Mode | n/a |
| Bing, Microsoft Copilot | `bingbot` | Copilot answers from the Bing index | Yes (Edge) |
| DuckDuckGo | `DuckDuckBot`, `DuckAssistBot` | Results come largely from Bing, plus its own crawler | Not documented |
| Brave Search | none of its own | Independent index; obeys the rules written for Googlebot | Not documented |
| ChatGPT search | `OAI-SearchBot` | Blocking it removes a site from ChatGPT search answers | Not documented |
| OpenAI training / user fetches | `GPTBot` / `ChatGPT-User` | Training / pages a user asks about | Not documented |
| Claude | `Claude-SearchBot`, `ClaudeBot`, `Claude-User` | Search quality / training / user fetches | Not documented |
| Perplexity | `PerplexityBot`, `Perplexity-User` | Its search index / user fetches | Not documented |
| Apple (Spotlight, Siri, Safari) | `Applebot`, `Applebot-Extended` | Search; `-Extended` is a training opt-out only | "May render" |

Sources: Google (developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers, /crawling/docs/google-extended, /search/docs/fundamentals/gen-ai-controls), Bing (blogs.bing.com, learn.microsoft.com/en-us/copilot/plan/manage-public-web-access), OpenAI (developers.openai.com/api/docs/bots), Anthropic (support.claude.com article 8896518), Perplexity (docs.perplexity.ai/guides/bots), DuckDuckGo (duckduckgo.com/duckduckgo-help-pages/results/sources), Brave (search.brave.com/help/brave-search-crawler), Apple (support.apple.com/en-us/119829).

## What follows for this site

- **robots.txt allows everyone.** The goal is to be found, by search engines and AI assistants alike. Blocking a training token (GPTBot, ClaudeBot, Google-Extended) would not help discovery and could make models know less about him; blocking a search token would remove the site from that product. Brave follows Googlebot's rules, so Googlebot must stay open. If he ever wants to opt out of training, add groups for `GPTBot`, `ClaudeBot`, `Google-Extended` and `Applebot-Extended` only, never the search tokens.
- **Prerendering is required, not optional.** Only Google and Bing document that they run JavaScript; OpenAI, Anthropic and Perplexity don't. Google itself still recommends prerendering because "not all bots can run JavaScript".
- **llms.txt is a courtesy, not a ranking file.** Google says Search doesn't use it, and no AI company has said it reads one for answers. It is generated from the same content, so it costs nothing to keep accurate.
- **IndexNow reaches Bing** (and through it Copilot and most of DuckDuckGo), Yandex, Seznam, Naver, Yep, the Internet Archive and Amazon. Google doesn't take part; it reads the sitemap.
- **Sitemap dates must be true.** Google uses `lastmod` only when it is consistently accurate; Bing treats it as a recrawl signal. Dates come from git and are written in UTC.
- **AI Overviews and AI Mode** are controlled from Search Console ("Search generative AI control"); the site is included by default and should stay included.
- **Bing grounding opt-out** exists only as a per-page meta tag or header. Not used.
