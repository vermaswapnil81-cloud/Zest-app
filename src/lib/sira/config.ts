import 'server-only';

// Both names are server-only. Keep the existing Vercel secret in place.
export function openAIKey() {
  return process.env.OPENAI_API_KEY?.trim() || process.env.OPEN_AI_KEY?.trim();
}

export function voicePilotEnabled(userId: string) {
  return (
    process.env.SIRA_REALTIME_ENABLED === 'true' &&
    !!openAIKey() &&
    !!userId &&
    (process.env.SIRA_TEST_USER_IDS ?? '').split(',').some((id) => id.trim() === userId)
  );
}
