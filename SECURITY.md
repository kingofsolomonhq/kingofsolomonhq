# Security Model

KINGOFSOLOMON is a static, client-side app. This document states the security invariants the code must uphold. If you find code in this repo that violates any of them, that is a vulnerability — please report it.

## Invariants

1. **No backend.** The site ships as static files. There is no server, database, proxy, or API route under our control. Nothing can be collected because there is nowhere to collect it.
2. **The model API key stays in the user's browser.** It is stored in `localStorage` and sent only to the provider the user configured (`api.anthropic.com` or a user-supplied OpenAI-compatible base URL). Any code path that sends the key anywhere else is a critical bug.
3. **Exactly three network destinations.** The user's LLM provider (Anthropic path and OpenAI-compatible path in `src/lib/llm.ts`) and DexScreener's public API (`src/lib/solana.ts`). Adding a fetch to any other destination requires updating this document and a very good reason.
4. **Non-custodial, connect-only wallets.** `src/lib/wallet.ts` may connect, disconnect, and request signatures via the user's wallet extension. It must never create, import, store, or transmit keypairs or seed phrases.
5. **The user signs everything.** No transaction may be composed and submitted without an explicit wallet signature from the user. Transaction building is disabled entirely in the current build.
6. **No third-party scripts, analytics, or trackers.** HTML pages reference only same-origin assets.

## Verifying the invariants yourself

```bash
# every network call in the codebase (expect: llm.ts ×2, solana.ts ×1)
grep -rn "fetch(" src

# key handling (expect: localStorage only, sent to provider endpoints only)
grep -rn "apiKey" src

# trackers (expect: no hits)
grep -rniE "analytics|gtag|sendBeacon|hotjar|plausible" src *.html
```

Or live: open the site, open DevTools → Network, run a mission. Every outbound request is visible.

## Reporting

Open a GitHub issue, or DM [@kingofsolomonhq](https://x.com/kingofsolomonhq) on X for anything sensitive.
