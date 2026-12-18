// Only request model metadata. Never log credentials, provider response bodies or account identifiers.
const key = process.env.OPENAI_API_KEY?.trim() || process.env.OPEN_AI_KEY?.trim();
if (key && process.env.VERCEL_ENV === 'production') {
  const realtime = process.env.SIRA_REALTIME_MODEL || 'gpt-realtime-mini';
  const models = { voice: realtime, chat: 'gpt-4.1-mini', transcription: 'gpt-4o-mini-transcribe' };
  await Promise.all(
    Object.entries(models).map(async ([feature, id]) => {
      try {
        const result = await fetch('https://api.openai.com/v1/models/' + encodeURIComponent(id), {
          headers: { Authorization: 'Bearer ' + key },
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
        });
        const valid = result.ok && (await result.json()).id === id;
        console.log('ZEST_CHECK OpenAI', feature, valid ? 'accessible' : 'unverified', result.status);
      } catch {
        console.log('ZEST_CHECK OpenAI', feature, 'metadata check unavailable');
      }
    }),
  );
}
