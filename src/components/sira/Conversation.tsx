import type { ButtonHTMLAttributes } from 'react';
export function Suggestion({ className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) { return <button {...props} type={type} className={`z-suggestion ${className}`.trim()} />; }
export function UserReply({ text }: { text: string }) { return <p className="z-reply">You: {text}</p>; }
