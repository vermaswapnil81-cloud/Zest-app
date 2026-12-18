# Sira Phase 03 / Phase 04 foundation

The guided setup is deterministic, not a simulated LLM. It asks for cooking experience, diet, exclusions, allergy status and language. Confirming saves validated preferences and marks the signed-in profile complete in a single database transaction. No raw audio or transcript is stored by Zest. Unconfirmed answers are held in memory and lost on refresh; resumable drafts are a follow-up. See README.md for current kitchen features and optional recipe-aware AI.

## Guided voice
Browser microphone permission is requested only on the Enable microphone button. The temporary permission stream is closed immediately. Read-aloud uses browser speech synthesis. Tap to speak uses browser speech recognition when available; recognition services may send audio to a browser vendor. Review the recognised words and confirm the selected answer before advancing. Touch works without any voice permissions. English/Hindi/Hinglish spoken prompts are included; complete localized UI and browser compatibility tests are pending. The CSS orb is interim artwork, not the original Figma asset.

## Private realtime AI pilot
The optional WebRTC pilot uses the unified OpenAI Realtime calls endpoint; API key stays server-side and authenticated user UUID must be in the server-side test allowlist. It has voice, text-input, mute, interrupt, disconnect, a client-side five-minute limit and visibility cleanup. It intentionally has no app-state tools and cannot save preferences. Provider integration is untested until credentials are configured. Before public rollout, add durable per-user session quotas, server-side termination/cost controls, moderation, provider privacy review, and tests. Do not expose this paid endpoint broadly.
Set production variables in Vercel, never in GitHub:
- SIRA_REALTIME_ENABLED=true
- OPENAI_API_KEY (sensitive server-only project key). The existing Vercel name OPEN_AI_KEY also works. Set one of these names. API usage is billed separately from ChatGPT.
- SIRA_TEST_USER_IDS (comma-separated test user UUIDs from Supabase Auth)
- SIRA_REALTIME_MODEL (optional supported realtime model; default gpt-realtime-mini)
Only activate after the owner approves provider costs and sets spend controls. The browser cap is not a security or billing boundary. A production build checks model metadata with a configured key. The check sends no audio or prompts and does not establish paid quota. The private voice and cooking chat features require a signed-in, approved user and explicit opt-in. The server derives the recipe and current step from the catalog. A server instance accepts up to three voice connection attempts per minute per approved user. Run `npm run test:openai` to test access controls and context with local fixtures.
References: https://developers.openai.com/api/docs/guides/realtime-webrtc ; https://developers.openai.com/api/docs/guides/realtime

## Verification checklist
- Confirm production build and sign-in still work.
- Allow/deny microphone on Android, iOS, desktop; confirm tracks stop on navigation and text path works.
- Test unsupported recognition, silence, correction, read-aloud interruption and disabled audio.
- Verify preference confirmation, unknown vs none, DB constraints, owner isolation, repeat completion and home routing.
- Activate private AI pilot only after spending approval; test live mic, typed input, reconnect, interruption and timing. No AI-led preference tool calls yet.

## Voice-first revision
The initial questionnaire has been replaced by a turn-based spoken setup. After a single permission gesture, prompts are spoken automatically, recognition starts after playback, and recognized answers advance the dialogue without pressing Next. Explicit verbal confirmation triggers the same validated transactional save. Pause/resume and an opt-in text conversation are accessibility and recovery controls. The assistant is deterministic until live AI integration is configured; it does not claim unrestricted natural-language understanding. Silence pauses the microphone rather than leaving it open. The separate AI pilot is available after onboarding.

## Foreground wake-up
After explicit voice consent, idle onboarding switches to browser-recognized “Hey Sira” standby, retaining current dialog. The optional AI pilot releases its paid WebRTC connection after 60 seconds of inactivity or the five-minute cap, and a recognized wake phrase opens a fresh session (not model-context restoration). Explicit mute/end, hidden document and unmount disable wake-up. Browser speech services may process ambient audio; this is not a local keyword detector, speaker verification, a background service, or guaranteed offline recognition. No nonmatching standby transcript is retained by Zest. A fresh permission gesture may be required on some browsers. Verify actual microphone lifecycle and wake-up on supported devices before launch.
