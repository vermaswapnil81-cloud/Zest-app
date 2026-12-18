# Zest

A responsive Next.js cooking companion. Install Node 22 or 24 and run `npm ci`, then `npm run dev`. Open the root page on port 3000. No external services are needed for guest cooking. The original design prototype is in index.html. The standalone card preview is in preview.html.

## Try Zest

Open [the kitchen](https://zest-app-5rpd.vercel.app/) without an account. Choose “Something with paneer” and select Paneer butter masala. Adjust the servings and start cooking. Swipe to the next step, start its timer and tap “I’m stuck”. Ask “What if I don’t have cream?” or “My sauce is too salty”. Exit and open My Kitchen to resume.

[Meet Sira](https://zest-app-5rpd.vercel.app/welcome) guides you through preferences by voice or text. Guests can edit or clear preferences in Profile. Review the ingredients yourself. Sira filters recommendations, Explore and new meal plans using your diet and recognized ingredient restrictions. Unknown preferences leave suggestions available. Filtering cannot identify every ingredient, derivative or cross-contact risk. Check labels and review saved recipes and existing plans before cooking.

The mobile design follows the supplied Figma screens. Desktop uses a wider layout with the same recipes and controls. The catalog contains 32 vegetarian, vegan and egg recipes. Cooking times are estimates.

## Cooking

Explore by ingredient, filter by meal, save recipes and use the pantry to find matches. Ingredients scale from two servings. Add unchecked ingredients to your shopping list. The planner suggests lunch and dinner for open slots and lets you review or shuffle before saving. Shopping for a day or week adds quantities for identical ingredient labels in that selection. Identical lines already on the list are deduplicated. Review quantities before shopping. Move purchased ingredients to the pantry to find recipes that use them. Photos and credits are listed in [docs/PHOTOS.md](docs/PHOTOS.md). Always check packaged ingredients and cross-contact independently.

For a visual check, tap the step image or ask “What should it look like?” in cooking mode. Tap again to zoom. Select a thumbnail in Method to start at a specific step. Use the cooking times and temperature guidance to check doneness.

All 93 intermediate illustrations are bundled locally. The final steps use the existing recipe photos. After changing the catalog, update the scene descriptions in `scripts/steps.txt` and run `node scripts/render-steps.mjs` to regenerate the WebP files and visual cues.

Swipe the featured recipe, week or cooking steps. Use the directional buttons for keyboard navigation. Keep the tab open for timer alerts. Guest kitchens are local to this browser and do not automatically merge with accounts.

## Hands-free cooking

On opening Zest, choose Enable microphone and allow browser access. Say “What can I say?” for examples, “Update preferences” for voice setup, or “Plan my week”, “Shuffle” and “Confirm plan” to schedule meals. Choosing Not now skips the prompt for this tab. Tap the mic later to enable voice or choose Test microphone for a five-second input meter. Say “Check microphone” to test recognition and playback. Browser speech recognition may process audio remotely. Keep the tab visible. Say “Mute” or hide the tab to stop listening.

Try “Something with paneer”, “One”, “Save this recipe”, “Add ingredients to my shopping list”, “Plan for tomorrow dinner”, then “Start cooking”. Swipe left or right across the cooking screen. With voice enabled, Sira reads the new step. Try “I’m stuck”, “Repeat”, “Set a timer for two minutes”, “Pause timer”, “Resume timer”, “How much time is left?” or “Exit cooking”. After silence, say “Hey Sira, next step” as one phrase. Commands are primarily in English, with common Hindi step controls. Recognition and voice availability vary by device.

## Accounts and Sira

Follow [authentication setup](docs/AUTH_SETUP.md) and apply **all** Supabase migrations in order, including the kitchens table. Signed-in users access /home after setup. Saved account changes replace the kitchen document, so avoid simultaneous edits across devices. Missing kitchen storage falls back to device storage. Apply the migration before launching.

Sira supports typed questions, optional browser speech and wake-up, recipe search, step navigation and timers. Try “A quick dinner for two”, “Next step”, “Set a timer for 5 minutes”, “What can I substitute for tahini?” or “Too salty”. When first used, Sira loads the bundled 2.2 MB potion-base-8M embedding model via mini-semantic-search. Local guidance combines semantic matching with recipe constraints and curated cooking advice. It falls back to keyword matching if the model cannot load. The last ten exchanges stay in memory until refresh or New chat. It cannot answer arbitrary questions. Where the browser supports the LanguageModel API, the voice and chat panels offer optional on-device generation. Downloading the browser model can take several GB and requires a user gesture.

For server AI, configure the existing authenticated pilot per [docs/SIRA_SETUP.md](docs/SIRA_SETUP.md). Allowlisted users can opt into OpenAI answers inside Ask Sira. The server sends the question, up to three previous exchanges and the active recipe context to gpt-4.1-mini. Realtime voice is separate in Profile. Keep keys server-only. The text endpoint has per-process throttling only. Configure durable quotas and review privacy, provider costs and terms before public release.

## Checks

Run `npm run typecheck`, `npm run build` and the local test scripts for foundation, auth, home, voice setup, wake word and database. The separate test:live command requires a configured Supabase project and creates and deletes one temporary test account. For guest browser regression tests, run the app on port 3000, install Python Playwright plus Chromium and run `python scripts/check-kitchen.py`, `python scripts/check-preferences.py` `python scripts/check-sira.py` and `python scripts/check-hands-free.py`. Set BASE_URL to target a different local port. Set CHROMIUM_PATH if Chromium is outside /usr/bin. The database test runs the migrations in disposable PGlite with local Supabase role and user fixtures. The hands-free test uses Chromium’s synthetic microphone, scripted recognition transcripts and stubbed playback. It checks command handling, gesture integration and microphone cleanup. It cannot verify recognition accuracy on a physical device.
