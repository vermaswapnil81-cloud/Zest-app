import type { InputHTMLAttributes } from 'react';
export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & { id: string; label: string; error?: string; helper?: string };
export function TextField({ id, label, error, helper, className = '', ...props }: TextFieldProps) {
  const describedBy = [helper && `${id}-helper`, error && `${id}-error`, props['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return <div className="z-field"><label className="z-label" htmlFor={id}>{label}</label><input {...props} id={id} className={`z-input ${className}`.trim()} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={describedBy} />{helper && <p id={`${id}-helper`} className="z-helper">{helper}</p>}{error && <p id={`${id}-error`} className="z-error" role="alert">{error}</p>}</div>;
}
