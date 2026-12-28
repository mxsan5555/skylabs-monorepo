import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { MdDialog } from '@material/web/dialog/dialog.js';
import type { MdFilledButton } from '@material/web/button/filled-button.js';
import { Dialog, FilledButton, Icon, OutlinedTextField, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { useSetBreadcrumbs } from '../../../admin/breadcrumb-context';
import {
  getHowItWorksContent,
  updateHowItWorksContent,
  listHowItWorksSteps,
  createHowItWorksStep,
  updateHowItWorksStep,
  deleteHowItWorksStep,
  reorderHowItWorksSteps,
  type HowItWorksContent,
  type HowItWorksContentInput,
  type HowItWorksStep,
  type HowItWorksStepInput,
} from '../../../../api/rbac/how-it-works';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { useConfirmDialog } from '../../../components/confirm-dialog';
import { extractHowItWorksStepFieldErrors, extractSiteContentFieldErrors, type HowItWorksStepFieldKey } from './field-errors';
import { renderCheckbox } from '../../../components/form-controls/form-controls';

type ContentFieldKey = keyof HowItWorksContentInput;

const STEP_COLUMNS = JSON.stringify([
  { key: 'Title', label: 'Title' },
  { key: 'Step', label: 'Step' },
  { key: 'Description', label: 'Description' },
  { key: 'Icon', label: 'Icon' },
  { key: 'Status', label: 'Status', type: 'status', statusMap: { Active: 'success', Inactive: 'error' } },
]);

const EMPTY_CONTENT_FORM: HowItWorksContentInput = { heroTitle: '', heroSubtitle: '', metaTitle: '', metaDescription: '' };

/** Create/edit dialog for one How It Works step — same `submittingRef` double-submit guard +
 *  per-field-error shape as `faq-form-dialog.tsx`. `icon` is a plain text input for a Material
 *  Symbol name (rendered client-side via `<md-icon>`, matching msd-api's own schema doc comment
 *  on `HowItWorksStep.icon`) — there is no icon picker anywhere in this app to reuse. */
function StepFormDialog({
  dialogRef,
  step,
  onSave,
  onClose,
}: {
  dialogRef: RefObject<MdDialog>;
  step?: HowItWorksStep;
  onSave: (input: HowItWorksStepInput) => Promise<HowItWorksStep | void>;
  onClose?: () => void;
}) {
  const [form, setForm] = useState<HowItWorksStepInput>({
    title: step?.title ?? '',
    description: step?.description ?? '',
    icon: step?.icon ?? '',
    sortOrder: step?.sortOrder ?? 0,
    isActive: step?.isActive ?? true,
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<HowItWorksStepFieldKey, string>> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const saveButtonRef = useRef<MdFilledButton>(null);

  const submit = async () => {
    if (submittingRef.current) return;
    setError('');
    setFieldErrors(null);
    if (!form.title.trim() || !form.description.trim()) {
      setError('Title and description are required.');
      return;
    }
    submittingRef.current = true;
    if (saveButtonRef.current) saveButtonRef.current.disabled = true;
    setSubmitting(true);
    try {
      await onSave({ ...form, icon: form.icon?.trim() || undefined });
      dialogRef.current?.close();
    } catch (err) {
      const fields = extractHowItWorksStepFieldErrors(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        setError(err instanceof ApiRequestError ? err.message : 'Could not save step.');
      }
    } finally {
      submittingRef.current = false;
      if (saveButtonRef.current) saveButtonRef.current.disabled = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog ref={dialogRef} onClose={onClose}>
      <div slot="headline">{step ? 'Edit step' : 'New step'}</div>
      <div slot="content" className="form-grid">
        <OutlinedTextField
          label="Title"
          value={form.title}
          onInput={(e: Event) => setForm((f) => ({ ...f, title: (e.target as HTMLInputElement).value }))}
        />
        {fieldErrors?.title && <p className="error-state" role="alert">{fieldErrors.title}</p>}

        <OutlinedTextField
          label="Description"
          type="textarea"
          rows={3}
          value={form.description}
          onInput={(e: Event) => setForm((f) => ({ ...f, description: (e.target as HTMLTextAreaElement).value }))}
        />
        {fieldErrors?.description && <p className="error-state" role="alert">{fieldErrors.description}</p>}

        <OutlinedTextField
          label="Icon"
          value={form.icon ?? ''}
          onInput={(e: Event) => setForm((f) => ({ ...f, icon: (e.target as HTMLInputElement).value }))}
        />
        <p className="field-hint">Material Symbol name, e.g. search, star, local_shipping.</p>
        {fieldErrors?.icon && <p className="error-state" role="alert">{fieldErrors.icon}</p>}

        {renderCheckbox({
          label: 'Active',
          className: 'widget-assign-row__label',
          checked: form.isActive ?? true,
          onChange: (isActive) => setForm((f) => ({ ...f, isActive })),
        })}

        {error && <p className="error-state" role="alert">{error}</p>}
      </div>
      <div slot="actions">
        <TextButton onClick={() => dialogRef.current?.close()}>Cancel</TextButton>
        <FilledButton ref={saveButtonRef} onClick={submit} disabled={submitting}>
          {submitting ? 'Saving…' : 'Save'}
        </FilledButton>
      </div>
    </Dialog>
  );
}

/**
 * How It Works admin page — an intro (hero) singleton form (same GET/PATCH shape as
 * `about-us.tsx`) plus a flat, manually reorderable list of steps below it. Step counts are small
 * (a handful), so the steps section is a plain list with up/down arrow buttons (mirroring
 * `blog-block-editor.tsx`'s reorder interaction) rather than a `<sky-data-table>`.
 */
export function HowItWorksPage() {
  const { token, can } = useAuth();
  useSetBreadcrumbs([{ label: 'CMS' }, { label: 'Static' }, { label: 'How It Works' }]);
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const canEdit = can('cms.how-it-works', 'edit');
  const canCreate = can('cms.how-it-works', 'create');
  const canDelete = can('cms.how-it-works', 'delete');

  const [content, setContent] = useState<HowItWorksContent | null>(null);
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState('');
  const [contentForm, setContentForm] = useState<HowItWorksContentInput>(EMPTY_CONTENT_FORM);
  const [contentFieldErrors, setContentFieldErrors] = useState<Partial<Record<ContentFieldKey, string>> | null>(null);
  const [savingContent, setSavingContent] = useState(false);
  const contentSubmittingRef = useRef(false);

  const [steps, setSteps] = useState<HowItWorksStep[]>([]);
  const [stepsLoading, setStepsLoading] = useState(true);
  const [stepsError, setStepsError] = useState('');
  const [editingStep, setEditingStep] = useState<HowItWorksStep | null>(null);
  const stepsTableRef = useRef<HTMLElement>(null);
  const addStepDialogRef = useRef<MdDialog>(null);
  const editStepDialogRef = useRef<MdDialog>(null);

  // Open the keyed Edit dialog only after React commits (and remounts it for) the selected row;
  // calling show() in the click handler hit the element that was about to be replaced.
  useEffect(() => {
    if (editingStep) editStepDialogRef.current?.show();
  }, [editingStep]);

  const loadContent = useCallback(async () => {
    setContentLoading(true);
    setContentError('');
    try {
      const { data } = await getHowItWorksContent(token);
      setContent(data);
      setContentForm({
        heroTitle: data.heroTitle,
        heroSubtitle: data.heroSubtitle,
        metaTitle: data.metaTitle ?? '',
        metaDescription: data.metaDescription ?? '',
      });
    } catch (err) {
      setContentError(err instanceof ApiRequestError ? err.message : 'Could not load How It Works content.');
    } finally {
      setContentLoading(false);
    }
  }, [token]);

  const loadSteps = useCallback(async () => {
    setStepsLoading(true);
    setStepsError('');
    try {
      const { data } = await listHowItWorksSteps(token);
      setSteps(data);
    } catch (err) {
      setStepsError(err instanceof ApiRequestError ? err.message : 'Could not load steps.');
    } finally {
      setStepsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    loadSteps();
  }, [loadSteps]);

  const submitContent = async () => {
    if (contentSubmittingRef.current) return;
    const payload: HowItWorksContentInput = {
      ...contentForm,
      metaTitle: contentForm.metaTitle?.trim() || undefined,
      metaDescription: contentForm.metaDescription?.trim() || undefined,
    };
    // Nothing edited: no API call and no "saved" message.
    if (content && skipIfUnchanged(payload, content, Object.keys(payload))) return;
    contentSubmittingRef.current = true;
    setSavingContent(true);
    setContentError('');
    setContentFieldErrors(null);
    try {
      const { data } = await updateHowItWorksContent(token, payload);
      setContent(data);
      showSnackbar('How It Works content saved.', { variant: 'success' });
    } catch (err) {
      const fields = extractSiteContentFieldErrors<ContentFieldKey>(err);
      if (fields) {
        setContentFieldErrors(fields);
        setContentError('Fix the highlighted fields and try again.');
      } else {
        const msg = err instanceof ApiRequestError ? err.message : 'Could not save How It Works content.';
        setContentError(msg);
        showSnackbar(msg, { variant: 'error' });
      }
    } finally {
      contentSubmittingRef.current = false;
      setSavingContent(false);
    }
  };

  const saveStep = async (input: HowItWorksStepInput, existing?: HowItWorksStep) => {
    if (existing) {
      // Nothing edited: no API call and no "Step updated." message; the dialog just closes.
      if (skipIfUnchanged(input, existing, Object.keys(input))) return existing;
      const { data } = await updateHowItWorksStep(token, existing.id, input);
      setSteps((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      showSnackbar('Step updated.', { variant: 'success' });
      return data;
    }
    const { data } = await createHowItWorksStep(token, input);
    setSteps((prev) => [...prev, data]);
    showSnackbar('Step added.', { variant: 'success' });
    return data;
  };

  const removeStep = async (step: HowItWorksStep) => {
    if (!(await confirm(`Delete "${step.title}"? This cannot be undone.`))) return;
    setStepsError('');
    try {
      await deleteHowItWorksStep(token, step.id);
      setSteps((prev) => prev.filter((s) => s.id !== step.id));
      showSnackbar('Step deleted.', { variant: 'success' });
    } catch (err) {
      const msg = err instanceof ApiRequestError ? err.message : 'Could not delete step.';
      setStepsError(msg);
      showSnackbar(msg, { variant: 'error' });
    }
  };

  const moveStep = async (index: number, direction: -1 | 1) => {
    const swapWith = index + direction;
    if (swapWith < 0 || swapWith >= steps.length) return;
    const next = [...steps];
    [next[index], next[swapWith]] = [next[swapWith], next[index]];
    setSteps(next);
    try {
      await reorderHowItWorksSteps(token, next.map((s) => s.id));
    } catch (err) {
      setSteps(steps); // revert on failure
      const msg = err instanceof ApiRequestError ? err.message : 'Could not reorder steps.';
      setStepsError(msg);
      showSnackbar(msg, { variant: 'error' });
    }
  };

  const stepRows = useMemo(
    () =>
      JSON.stringify(
        steps.map((step, i) => ({
          Step: i + 1,
          Title: step.title,
          Description: step.description,
          Icon: step.icon ?? '—',
          Status: step.isActive ? 'Active' : 'Inactive',
        })),
      ),
    [steps],
  );

  const stepActions = useMemo(
    () =>
      JSON.stringify([
        ...(canEdit
          ? [
              { icon: 'arrow_upward', label: 'Move earlier', event: 'move-up' },
              { icon: 'arrow_downward', label: 'Move later', event: 'move-down' },
              { icon: 'edit', label: 'Edit', event: 'edit' },
            ]
          : []),
        ...(canDelete ? [{ icon: 'delete', label: 'Delete', event: 'delete', variant: 'danger' }] : []),
      ]),
    [canEdit, canDelete],
  );

  useEffect(() => {
    const el = stepsTableRef.current;
    if (!el) return;
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; rowIndex: number }>).detail;
      const step = steps[detail.rowIndex];
      if (!step) return;
      if (detail.action === 'move-up') moveStep(detail.rowIndex, -1);
      else if (detail.action === 'move-down') moveStep(detail.rowIndex, 1);
      else if (detail.action === 'edit') setEditingStep(step);
      else if (detail.action === 'delete') removeStep(step);
    };
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => el.removeEventListener('sky-dt-row-action', onRowAction);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  if (contentLoading) {
    return (
      <div className="admin-page">
        <title>How It Works · MSD</title>
        <meta name="robots" content="noindex" />
        <p className="loading-state">Loading…</p>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <title>How It Works · MSD</title>
      <meta name="robots" content="noindex" />
      <header className="page-head">
        <div>
          <h1>How It Works</h1>
          <p>Edit the intro copy and numbered steps shown on the public How It Works page.</p>
          {content?.updatedAt && <p className="field-hint">Last saved {new Date(content.updatedAt).toLocaleString()}</p>}
        </div>
      </header>

      {contentError && <p className="error-state" role="alert">{contentError}</p>}
      <section className="panel form-grid form-grid--two" aria-labelledby="how-it-works-intro">
        <h2 id="how-it-works-intro" className="form-grid__full">Intro</h2>
        <OutlinedTextField
          label="Hero title"
          value={contentForm.heroTitle ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setContentForm((f) => ({ ...f, heroTitle: (e.target as HTMLInputElement).value }))}
          error={Boolean(contentFieldErrors?.heroTitle)}
          error-text={contentFieldErrors?.heroTitle}
        />
        <OutlinedTextField
          label="Hero subtitle"
          value={contentForm.heroSubtitle ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setContentForm((f) => ({ ...f, heroSubtitle: (e.target as HTMLInputElement).value }))}
          error={Boolean(contentFieldErrors?.heroSubtitle)}
          error-text={contentFieldErrors?.heroSubtitle}
        />
      </section>
      <section className="panel form-grid form-grid--two" aria-labelledby="how-it-works-intro-seo">
        <h2 id="how-it-works-intro-seo" className="form-grid__full">SEO (optional)</h2>
        <OutlinedTextField
          label="Meta title"
          value={contentForm.metaTitle ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setContentForm((f) => ({ ...f, metaTitle: (e.target as HTMLInputElement).value }))}
          error={Boolean(contentFieldErrors?.metaTitle)}
          error-text={contentFieldErrors?.metaTitle}
        />
        <OutlinedTextField
          label="Meta description"
          type="textarea"
          rows={2}
          value={contentForm.metaDescription ?? ''}
          disabled={!canEdit}
          onInput={(e: Event) => setContentForm((f) => ({ ...f, metaDescription: (e.target as HTMLTextAreaElement).value }))}
          error={Boolean(contentFieldErrors?.metaDescription)}
          error-text={contentFieldErrors?.metaDescription}
        />
      </section>

      {canEdit && (
        <div className="form-actions">
          <FilledButton onClick={submitContent} disabled={savingContent}>
            <Icon slot="icon" aria-hidden="true">save</Icon>
            {savingContent ? 'Saving…' : 'Save intro'}
          </FilledButton>
        </div>
      )}

      <section aria-labelledby="how-it-works-steps">
        <header className="page-head page-head--section">
          <h2 id="how-it-works-steps">Steps</h2>
          {canCreate && (
            <FilledButton onClick={() => addStepDialogRef.current?.show()}>
              <Icon slot="icon" aria-hidden="true">add</Icon>
              Add step
            </FilledButton>
          )}
        </header>

        {stepsError && <p className="error-state" role="alert">{stepsError}</p>}
        <sky-data-table no-skeleton
          ref={stepsTableRef as RefObject<HTMLElement>}
          caption="Steps"
          columns={STEP_COLUMNS}
          rows={stepRows}
          total={steps.length}
          page={1}
          page-size={100}
          loading={stepsLoading}
          actions={stepActions}
        />
      </section>

      {canCreate && <StepFormDialog dialogRef={addStepDialogRef} onSave={(input) => saveStep(input)} />}

      {canEdit && editingStep && (
        <StepFormDialog
          key={editingStep.id}
          dialogRef={editStepDialogRef}
          step={editingStep}
          onSave={(input) => saveStep(input, editingStep)}
          onClose={() => setEditingStep(null)}
        />
      )}
      {ConfirmDialog}
    </div>
  );
}

export default HowItWorksPage;
