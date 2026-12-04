// src/app/panel/[slug]/linkler/add-link-form.tsx
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { FormMessage } from '@/components/form-message';
import { LinkFields } from '@/components/link-fields';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { addLink } from './actions';

export function AddLinkForm({ slug }: { slug: string }) {
  const [state, formAction] = useActionState(addLink.bind(null, slug), initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <LinkFields />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Onaya gönder</SubmitButton>
    </form>
  );
}
