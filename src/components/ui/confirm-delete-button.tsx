'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TrashIcon } from './icons.tsx';
import { FormError } from './form-feedback.tsx';
import { useFormMutation } from './use-form-mutation.ts';

export function ConfirmDeleteButton({
  url,
  label = 'Eliminar',
  confirmLabel = 'Confirmar eliminación',
  toastMessage = 'Elemento eliminado.',
  fallbackError = 'No se pudo eliminar.',
  redirectTo,
}: {
  readonly url: string;
  readonly label?: string;
  readonly confirmLabel?: string;
  readonly toastMessage?: string;
  readonly fallbackError?: string;
  readonly redirectTo?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function confirmDelete() {
    await mutate({
      url,
      method: 'DELETE',
      fallbackError,
      toastMessage,
      keepPendingOnSuccess: Boolean(redirectTo),
      onSuccess: () => {
        setConfirming(false);
        if (redirectTo) {
          router.push(redirectTo);
        } else {
          router.refresh();
        }
      },
    });
  }

  return (
    <div className="inline-delete-control">
      {!confirming ? (
        <button
          type="button"
          className="danger-ghost-button"
          onClick={() => setConfirming(true)}
          disabled={pending}
        >
          <TrashIcon size={14} />
          <span>{label}</span>
        </button>
      ) : (
        <div className="confirm-delete-row" role="group" aria-label={confirmLabel}>
          <button
            type="button"
            className="danger-button"
            onClick={confirmDelete}
            disabled={pending}
          >
            {pending ? 'Eliminando…' : confirmLabel}
          </button>
          <button
            type="button"
            className="secondary-button compact-button"
            onClick={() => setConfirming(false)}
            disabled={pending}
          >
            Cancelar
          </button>
        </div>
      )}
      <FormError error={error} errorRef={errorRef} />
    </div>
  );
}
