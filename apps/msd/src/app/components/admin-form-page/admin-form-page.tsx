import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MdFilledButton } from '@material/web/button/filled-button.js';
import { FilledButton, Icon, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { ApiRequestError } from '../../../api/rbac/client';
import { useSetBreadcrumbs } from '../../admin/breadcrumb-context';

/** Loads the record an edit page shows. `record` is `undefined` while loading; `error` is set when it cannot be read. */
export function useAdminRecord<T>(id: string | undefined, load: (id: string) => Promise<{ data: T }>, failure: string) {
  const [record, setRecord] = useState<T>();
  const [error, setError] = useState('');
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!id) return;
    let live = true;
    loadRef
      .current(id)
      .then(({ data }) => live && setRecord(data))
      .catch((err) => live && setError(err instanceof ApiRequestError ? err.message : failure));
    return () => {
      live = false;
    };
  }, [id, failure]);

  return { record: id ? record : undefined, error: id ? error : '' };
}

/**
 * Chrome of an add / edit page in the admin console: back link, title, the form (children, usually
 * `.panel.form-grid` sections), the error line and the Cancel / Save bar. `onSubmit` runs once at a
 * time and the Save button is disabled while it runs; the page keeps its own validation, field errors
 * and navigation. Used instead of a dialog for forms with more than a field or two.
 */
export function AdminFormPage({
  title,
  heading,
  section,
  parents = [],
  backTo,
  backLabel,
  error,
  submitLabel = 'Save',
  children,
  onSubmit,
  onCancel,
}: {
  /** Browser tab title, without the app suffix. */
  title: string;
  heading: string;
  /** The list this page belongs to, shown in the header crumbs: Section › heading. */
  section: string;
  /** Group labels before the list crumb, e.g. `['CMS', 'Blog']`. */
  parents?: string[];
  backTo: string;
  backLabel: string;
  error?: string;
  submitLabel?: string;
  children: ReactNode;
  onSubmit: () => Promise<void> | void;
  onCancel: () => void;
}) {
  useSetBreadcrumbs([...parents.map((label) => ({ label })), { label: section, to: backTo }, { label: heading }]);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const saveButtonRef = useRef<MdFilledButton>(null);

  const submit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    if (saveButtonRef.current) saveButtonRef.current.disabled = true;
    setSubmitting(true);
    try {
      await onSubmit();
    } finally {
      submittingRef.current = false;
      if (saveButtonRef.current) saveButtonRef.current.disabled = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-page admin-page--wide admin-form">
      <title>{`${title} · MSD`}</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <TextButton href={backTo}>
            <Icon slot="icon" aria-hidden="true">arrow_back</Icon>
            {backLabel}
          </TextButton>
          <h1>{heading}</h1>
        </div>
      </header>
      {children}
      {error && <p className="error-state" role="alert">{error}</p>}
      <div className="form-actions">
        <TextButton onClick={onCancel}>Cancel</TextButton>
        <FilledButton ref={saveButtonRef} onClick={submit} disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </FilledButton>
      </div>
    </div>
  );
}

/** Placeholder while an edit page loads its record, or the error when it cannot. */
export function AdminFormStatus({ error }: { error: string }) {
  return (
    <div className="admin-page admin-page--wide" aria-busy={!error}>
      {error && <p className="error-state" role="alert">{error}</p>}
    </div>
  );
}
