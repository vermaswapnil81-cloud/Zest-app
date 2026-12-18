export type HomeTab = 'sira' | 'explore' | 'meal-plan' | 'kitchen';
export type HomeIntent =
  | { kind: 'navigate'; tab: HomeTab }
  | { kind: 'recipe'; query: 'paneer' | 'quick' }
  | { kind: 'profile' }
  | { kind: 'sleep' }
  | { kind: 'mute' }
  | { kind: 'repeat' }
  | { kind: 'unknown' };
export function homeIntent(raw: string): HomeIntent {
  const s = raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(hey |hi |okay |ok )?sira\s+/, '');
  if (/^(go to sleep|sleep|take a break|wait|सो जाओ|रुको)$/.test(s)) return { kind: 'sleep' };
  if (/^(mute|stop listening|turn off microphone|microphone off)$/.test(s)) return { kind: 'mute' };
  if (/^(repeat|say that again|repeat that|फिर से बोलो)$/.test(s)) return { kind: 'repeat' };
  if (/^(open |show |go to |go |take me to |switch to |view )?(my )?(profile|account|settings)$/.test(s))
    return { kind: 'profile' };
  if (
    /^(open |show |go to |go |take me to |switch to |view )?(my )?(meal plan|meal planner|planner)$/.test(
      s,
    )
  )
    return { kind: 'navigate', tab: 'meal-plan' };
  if (
    /^(open |show |go to |go |take me to |switch to |view )?(my )?(kitchen|shopping list|pantry)$/.test(
      s,
    )
  )
    return { kind: 'navigate', tab: 'kitchen' };
  if (
    /^(open |show |go to |go |take me to |switch to |view )?(explore|recipes|recipe discovery)$/.test(s)
  )
    return { kind: 'navigate', tab: 'explore' };
  if (/^(open |show |go to |go |take me to |switch to |view )?(home|sira|main screen)$/.test(s))
    return { kind: 'navigate', tab: 'sira' };
  if (/paneer|पनीर|try this recipe/.test(s)) return { kind: 'recipe', query: 'paneer' };
  if (/quick|dinner for two|जल्दी/.test(s)) return { kind: 'recipe', query: 'quick' };
  return { kind: 'unknown' };
}
export function greeting(hour: number) {
  return hour < 12 ? 'Good Morning,' : hour < 17 ? 'Good Afternoon,' : 'Good Evening,';
}
