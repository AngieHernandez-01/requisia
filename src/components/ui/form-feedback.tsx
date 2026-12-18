'use client';

import type { RefObject } from 'react';

export function FormError({
  error,
  errorRef,
  id,
}: {
  readonly error: string;
  readonly errorRef?: RefObject<HTMLParagraphElement | null>;
  readonly id?: string;
}) {
  if (!error) return null;
  return (
    <p ref={errorRef} id={id} className="error" role="alert" tabIndex={-1}>
      {error}
    </p>
  );
}

export function FormSuccess({ message }: { readonly message: string }) {
  if (!message) return null;
  return (
    <p className="success-message" role="status">
      {message}
    </p>
  );
}

export function SubmitButton({
  pending,
  label,
  pendingLabel = 'Guardando…',
  className = 'primary-button',
}: {
  readonly pending: boolean;
  readonly label: string;
  readonly pendingLabel?: string;
  readonly className?: string;
}) {
  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
