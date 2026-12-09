export const voiceLabels = {
  idle: 'Microphone off', standby: 'Standby · listening for Hey Sira', connecting: 'Connecting…', ready: 'Ready', listening: 'Listening…',
  user_speaking: 'Hearing you…', processing: 'Thinking…', assistant_speaking: 'Sira is speaking…',
  interrupted: 'Interrupted', clarifying: 'Let’s clarify', muted: 'Microphone muted',
  reconnecting: 'Reconnecting…', error: 'Voice unavailable',
} as const;
export type VoiceState = keyof typeof voiceLabels;
