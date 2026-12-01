'use client';

import { useRouter } from 'next/navigation';
import { SparklesIcon } from '../ui/icons.tsx';
import { FormError } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

export function ExampleProjectButton() {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();

  async function loadExample() {
    await mutate<{ id: string }>({
      url: '/api/projects/example',
      method: 'POST',
      fallbackError: 'No se pudo cargar el proyecto de ejemplo.',
      toastMessage: 'Proyecto de ejemplo cargado.',
      keepPendingOnSuccess: true,
      onSuccess: (result) => {
        if (result?.id) router.push(`/projects/${result.id}`);
      },
    });
  }

  return (
    <div className="example-project-action">
      <button type="button" className="secondary-button" onClick={loadExample} disabled={pending}>
        <SparklesIcon size={15} />
        <span>{pending ? 'Cargando ejemplo…' : 'Cargar proyecto de ejemplo'}</span>
      </button>
      <FormError error={error} errorRef={errorRef} />
    </div>
  );
}
