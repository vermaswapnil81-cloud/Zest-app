import { recipeContext } from '@/lib/sira/recipe-context';
import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { verifiedUser } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
import { openAIKey, voicePilotEnabled } from '@/lib/sira/config';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Bound rapid reconnects within one server instance. The account allowlist is also required.
const attempts = new Map<string, number[]>();
const fail = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
export async function POST(req: NextRequest) {
  const cfg = authConfig();
  if (!cfg || req.headers.get('origin') !== cfg.origin) return fail('Request not allowed.', 403);
  const session = await verifiedUser();
  if (!session) return fail('Sign in to connect Sira.', 401);
  if (!voicePilotEnabled(session.user.id))
    return fail('Live AI voice is not enabled for this account.', 503);
  if (!req.headers.get('content-type')?.startsWith('application/sdp'))
    return fail('Invalid connection request.', 415);
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > 65536) return fail('Connection request too large.', 413);
  const sdp = await req.text();
  if (sdp.length > 65536 || !sdp.startsWith('v=0')) return fail('Invalid connection request.', 400);
  const now = Date.now();
  const recent = (attempts.get(session.user.id) ?? []).filter((t) => now - t < 60000);
  if (recent.length >= 3)
    return fail('Please wait a minute before starting another voice session.', 429);
  attempts.set(session.user.id, [...recent, now]);
  const recipe = recipeContext(
    req.headers.get('x-zest-recipe'),
    Number(req.headers.get('x-zest-servings')),
    Number(req.headers.get('x-zest-step') ?? -1),
  );
  const fd = new FormData();
  fd.set('sdp', sdp);
  fd.set(
    'session',
    JSON.stringify({
      type: 'realtime',
      model: process.env.SIRA_REALTIME_MODEL || 'gpt-realtime-mini',
      instructions:
        'You are Sira, Zest’s warm, concise cooking companion. Speak naturally in English, Hindi, or Hinglish as requested. You can give cooking advice. You cannot save preferences, complete setup, start timers or change app data. Never claim to have done so. Ask one question at a time; do not request account details or sensitive information. For food safety and allergies, do not assume ingredients are safe. Keep responses short. Use the current step when the cook asks for help. Recipe context at the start of the call: ' +
        JSON.stringify(recipe),
      max_output_tokens: 500,
      audio: {
        input: {
          transcription: { model: 'gpt-4o-mini-transcribe' },
          turn_detection: { type: 'server_vad', create_response: true, interrupt_response: true },
        },
        output: { voice: 'marin' },
      },
    }),
  );
  try {
    const res = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + openAIKey(),
        'OpenAI-Safety-Identifier': createHash('sha256')
          .update('zest:' + session.user.id)
          .digest('hex'),
      },
      body: fd,
      signal: AbortSignal.timeout(20000),
    });
    if (res.status === 429)
      return fail('OpenAI usage limit reached. Try voice commands or check API billing.', 429);
    if (!res.ok) return fail('Live conversation could not connect. Try voice commands instead.', 502);
    return new NextResponse(await res.text(), {
      status: 200,
      headers: { 'Content-Type': 'application/sdp', 'Cache-Control': 'no-store' },
    });
  } catch {
    return fail('Voice service unavailable. Try again.', 502);
  }
}
