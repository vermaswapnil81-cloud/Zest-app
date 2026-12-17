# Zest

A responsive Next.js cooking companion. Install Node 22 or 24 and run `npm ci`, then `npm run dev`. Open the root page on port 3000. No external services are needed for guest cooking. The original design prototype is in index.html. The standalone card preview is in preview.html.

## Cooking

Explore by ingredient, filter by meal, save recipes and use the pantry to find matches. Ingredients scale from two servings. Shop unchecked ingredients or add an entire planned day. Identical shopping lines are deduplicated, so review quantities for repeated meals. Photos and credits are listed in [docs/PHOTOS.md](docs/PHOTOS.md). Always check packaged ingredients and cross-contact independently.

Swipe the featured recipe, week or cooking steps. Use the directional buttons for keyboard navigation. Keep the tab open for timer alerts. Guest kitchens are local to this browser and do not automatically merge with accounts.

## Accounts and Sira

Follow [authentication setup](docs/AUTH_SETUP.md) and apply **all** Supabase migrations in order, including the kitchens table. Signed-in users access /home after setup. Saved account changes replace the kitchen document, so avoid simultaneous edits across devices. Missing kitchen storage falls back to device storage. Apply the migration before launching.

Sira supports typed questions, optional browser speech and wake-up, recipe search, step navigation and timers. Try “A quick dinner for two”, “Next step”, “Set a timer for 5 minutes”, “What can I substitute for tahini?” or “Too salty”. Local guidance retrieves curated answers from examples. It cannot answer arbitrary questions. Browsers with an already available LanguageModel can opt into on-device generation.

For server AI, configure the existing authenticated pilot per [docs/SIRA_SETUP.md](docs/SIRA_SETUP.md). Allowlisted users can opt into OpenAI answers inside Ask Sira. The server sends one question and the active recipe context to gpt-4.1-mini. Realtime voice is separate in Profile. Keep keys server-only. The text endpoint has per-process throttling only. Configure durable quotas and review privacy, provider costs and terms before public release.

## Checks

Run `npm run typecheck`, `npm run build` and each test script in package.json. For guest browser regression tests, run the app on port 3000, install Python Playwright plus Chromium and run `python scripts/check-kitchen.py`. Set CHROMIUM_PATH if Chromium is outside /usr/bin. The browser tests cover the local flow without live microphones, credentials or external AI.
