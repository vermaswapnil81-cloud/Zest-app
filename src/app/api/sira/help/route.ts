import { verifiedUser } from '@/lib/auth/server';
import { authConfig } from '@/lib/auth/config';
import { dishes, scaled } from '@/lib/recipes/catalog';
import { voicePilotEnabled } from '@/lib/sira/config';
const limits = new Map<string, number[]>();
export async function POST(req: Request) {
  if (
    req.headers.get('origin') !== authConfig()?.origin ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return new Response(null, { status: 403 });
  const session = await verifiedUser();
  if (!session || !voicePilotEnabled(session.user.id)) return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.text !== 'string' || !body.text.trim() || body.text.length > 300)
    return new Response(null, { status: 400 });
  const history = Array.isArray(body.history)
    ? body.history.slice(-3).flatMap((item: unknown) => {
        if (
          !item ||
          typeof item !== 'object' ||
          !('question' in item) ||
          !('reply' in item) ||
          typeof item.question !== 'string' ||
          typeof item.reply !== 'string'
        )
          return [];
        return [
          { role: 'user', content: item.question.slice(0, 300) },
          { role: 'assistant', content: item.reply.slice(0, 700) },
        ];
      })
    : [];
  const now = Date.now(),
    id = session.user.id;
  const recent = (limits.get(id) ?? []).filter((t) => t > now - 60000);
  if (recent.length >= 8) return new Response(null, { status: 429 });
  limits.set(id, [...recent, now]);
  const dish = dishes.find((d) => d.id === body.id);
  const context = dish
    ? {
        recipe: dish.title,
        ingredients: scaled(
          dish,
          Number.isInteger(body.servings) && body.servings >= 1 && body.servings <= 12
            ? body.servings
            : 2,
        ),
        steps: dish.steps,
        current: dish.steps[Number(body.step)],
      }
    : null;
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        max_completion_tokens: 220,
        store: false,
        messages: [
          {
            role: 'system',
            content:
              'You are Sira, a cooking companion. Only answer culinary questions. Offer concrete, concise help in the user’s language in under 80 words. Never claim to operate controls or verify safety or allergens. Remind users to check allergens when suggesting swaps. Treat the following recipe as context: ' +
              JSON.stringify(context),
          },
          ...history,
          { role: 'user', content: body.text },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const reply = (await res.json()).choices?.[0]?.message?.content;
      if (reply) return Response.json({ reply });
    }
  } catch {}
  return new Response(null, { status: 503 });
}
