// Normalize speech variants while leaving ingredient questions intact.
const shortcuts: Record<string, string> = {
  'next please': 'next',
  'next instruction': 'next',
  'next one': 'next',
  'go to the next step': 'next',
  'go back': 'previous',
  'go back one step': 'previous',
  'last step': 'previous',
  'say it again': 'repeat',
  'repeat the step': 'repeat',
  'repeat this step': 'repeat',
  'read it again': 'repeat',
  'read ingredients': 'ingredients',
  'what do i need': 'ingredients',
  'start recipe': 'start cooking',
  'let’s cook': 'start cooking',
  "let's cook": 'start cooking',
  'i need help': 'help with this step',
  help: 'help with this step',
  'help me': 'help with this step',
  finish: 'finish cooking',
  'i am done': 'finish cooking',
  "i'm done": 'finish cooking',
  अगला: 'next',
  'अगला स्टेप': 'next',
  'अगला कदम': 'next',
  आगे: 'next',
  'आगे बढ़ो': 'next',
  'agla step': 'next',
  पिछला: 'previous',
  'पिछला स्टेप': 'previous',
  पीछे: 'previous',
  'pichla step': 'previous',
  'फिर से': 'repeat',
  दोहराओ: 'repeat',
  'दोबारा बताओ': 'repeat',
  'फिर से बताओ': 'repeat',
  'शुरू करो': 'start cooking',
  'खाना बनाना शुरू करो': 'start cooking',
  'टाइमर लगाओ': 'set a timer',
  'मदद करो': 'help with this step',
  सामग्री: 'ingredients',
  'सुनना बंद करो': 'mute',
  पहला: 'one',
  एक: 'one',
  दूसरा: 'two',
  दो: 'two',
  'पनीर से कुछ': 'something with paneer',
  'पनीर बटर मसाला': 'paneer butter masala',
  'पालक पनीर': 'palak paneer',
};
export function normalizeCommand(raw: string) {
  const s = raw
    .toLowerCase()
    .trim()
    .replace(/[.!?।]+$/, '')
    .replace(
      /^(?:(?:okay|ok|hey|hello|hi|हे|ओके) )?(?:sira|seera|sierra|sarah|siri|syra|सीरा|सिरा|सारा)[, ]+/,
      '',
    )
    .replace(/^please /, '')
    .replace(/,? please$/, '')
    .trim();
  return Object.hasOwn(shortcuts, s) ? shortcuts[s] : s;
}
const numbers =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(
    ' ',
  );
const tens: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60 };
export function spokenSeconds(text: string) {
  const s = text
    .replace(/([०-९])/g, (d) => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/मिनट/g, ' minutes')
    .replace(/सेकंड/g, ' seconds')
    .replace(/\bhalf (?:a )?minute\b/g, '30 seconds')
    .replace(
      /\b(twenty|thirty|forty|fifty|sixty)(?:[ -](one|two|three|four|five|six|seven|eight|nine))?\b/g,
      (_, a, b) => String(tens[a] + (b ? numbers.indexOf(b) : 0)),
    )
    .replace(/\b[a-z]+\b/g, (w) => (numbers.includes(w) ? String(numbers.indexOf(w)) : w))
    .replace(/\ban? (minute|hour)\b/g, '1 $1');
  const matches = [...s.matchAll(/(\d+(?:\.\d+)?)[ -]*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/g)];
  if (!matches.length) return null;
  return Math.round(
    matches.reduce(
      (sum, [, amount, unit]) =>
        sum + Number(amount) * (unit[0] === 'h' ? 3600 : unit[0] === 'm' ? 60 : 1),
      0,
    ),
  );
}
export function sayDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60),
    rest = seconds % 60;
  return (
    [
      minutes && minutes + ' minute' + (minutes === 1 ? '' : 's'),
      rest && rest + ' second' + (rest === 1 ? '' : 's'),
    ]
      .filter(Boolean)
      .join(' and ') || '0 seconds'
  );
}
