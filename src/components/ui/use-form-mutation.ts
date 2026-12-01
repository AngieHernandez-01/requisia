'use client';

import { useEffect, useRef, useState } from 'react';

export interface MutationRequestOptions<TResult> {
  readonly url: string;
  readonly method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body: unknown;
  readonly fallbackError: string;
  readonly successMessage?: string;
  readonly keepPendingOnSuccess?: boolean;
  readonly onSuccess?: (result: TResult | undefined) => void;
}

export function useFormMutation() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  async function mutate<TResult = Record<string, unknown>>(
    options: MutationRequestOptions<TResult>,
  ): Promise<boolean> {
    setError('');
    setSuccess('');
    setPending(true);
    let succeeded = false;

    try {
      const response = await fetch(options.url, {
        method: options.method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(options.body),
      });

      let result: (TResult & { error?: string }) | undefined;
      if (response.status !== 204) {
        const contentType = response.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          result = (await response.json()) as TResult & { error?: string };
        }
      }

      if (!response.ok) {
        setError(result?.error ?? options.fallbackError);
        return false;
      }

      succeeded = true;
      if (options.successMessage) setSuccess(options.successMessage);
      options.onSuccess?.(result);
      return true;
    } catch {
      setError('No se pudo conectar con el servicio. Inténtalo de nuevo.');
      return false;
    } finally {
      if (!(succeeded && options.keepPendingOnSuccess)) {
        setPending(false);
      }
    }
  }

  return { pending, error, success, errorRef, mutate };
}
