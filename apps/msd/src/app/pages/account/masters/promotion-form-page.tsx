import { createElement, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams, useSearchParams, Navigate } from 'react-router-dom';
import type { MdFilledButton } from '@material/web/button/filled-button.js';
import { FilledButton, OutlinedSelect, OutlinedTextField, SelectOption, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import {
  BANNER_BUTTON_ROLES,
  BANNER_COLOR_ROLES,
  BANNER_SLOTS,
  PROMOTION_ROUTE_ALLOW_LIST,
  createPromotion,
  getPromotion,
  updatePromotion,
  type BannerSlot,
  type Promotion,
} from '../../../../api/rbac/promotions';
import { listCategories, type Category } from '../../../../api/rbac/categories';
import { GLOBAL_STATE_SENTINEL, type StateItem } from '../../../../api/rbac/home-hero';
import { ApiRequestError } from '../../../../api/rbac/client';
import { MediaUploader } from '../../../components/media-uploader';
import { CtaBannerCard } from '../../../components/banner-slot/banner-slot';
import { extractFieldErrors } from '../../../../utils/field-errors';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { skipIfUnchanged } from '../../../../utils/dirty';
import { StateItemPicker } from './state-item-picker';
import { GLOBAL_LABEL } from './state-picker';
import { RolePicker, buildBannerInput, formFromPromotion, type BannerForm, type PromotionFieldKey } from './promotions';
import './promotion-form-page.css';

const LIST_PATH = '/account/masters/promotions';
/** The list for one state, so Back / Cancel / Save return to where you were. */
const listPathFor = (state: string | null) => `${LIST_PATH}?state=${encodeURIComponent(state ?? GLOBAL_STATE_SENTINEL)}`;

/**
 * Add / edit one CTA banner on its own page (`/account/masters/promotions/new?state=…` and
 * `/account/masters/promotions/:id/edit`): the form in sections beside a live preview that stays in
 * view, one Save bar, and the banner image in the same page once the banner exists. The list
 * screen (`PromotionManagement`) links here.
 */
export function PromotionFormPage() {
  const { token } = useAuth();
  const { id } = useParams();
  const [search] = useSearchParams();
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [loadError, setLoadError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    if (!id) return;
    let live = true;
    getPromotion(token, id)
      .then(({ data }) => live && setPromotion(data))
      .catch((err) => live && setLoadError(err instanceof ApiRequestError ? err.message : 'Could not load the banner.'));
    return () => {
      live = false;
    };
  }, [token, id]);

  useEffect(() => {
    listCategories(token, { scope: 'top', pageSize: 100 })
      .then(({ data }) => setCategories(data))
      .catch(() => setCategories([]));
  }, [token]);

  const rawState = search.get('state');
  // A new banner needs the state it is created for; without one, go back and choose.
  if (!id && rawState === null) return <Navigate to={LIST_PATH} replace />;

  if (id && loadError) {
    return (
      <div className="admin-page admin-page--wide">
        <p className="error-state" role="alert">{loadError}</p>
      </div>
    );
  }
  if (id && !promotion) return <div className="admin-page admin-page--wide" aria-busy="true" />;

  const state = id ? promotion?.state ?? null : rawState === GLOBAL_STATE_SENTINEL ? null : rawState;
  return <PromotionForm key={promotion?.id ?? 'new'} promotion={promotion ?? undefined} state={state} token={token} categories={categories} />;
}

function PromotionForm({
  promotion,
  state,
  token,
  categories,
}: {
  promotion?: Promotion;
  state: string | null;
  token: string | null;
  categories: Category[];
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState<BannerForm>(() => formFromPromotion(promotion));
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PromotionFieldKey, string>> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const saveButtonRef = useRef<MdFilledButton>(null);

  const set = <K extends keyof BannerForm>(key: K, value: BannerForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleSlot = (slot: BannerSlot, on: boolean) =>
    set('placements', on ? [...new Set([...form.placements, slot])] : form.placements.filter((s) => s !== slot));
  const goBack = () => navigate(listPathFor(state));

  const submit = async () => {
    if (submittingRef.current) return;
    if (!form.title.trim() || (form.showButton && !form.buttonLabel.trim())) {
      setError(form.showButton ? 'Headline and button label are required.' : 'Headline is required.');
      return;
    }
    if (form.placements.length === 0) {
      setError('Choose at least one place for this banner.');
      return;
    }
    if (form.showButton && form.destinationKind === 'ITEM' && !form.item) {
      setError('Choose the deal or product the button opens.');
      return;
    }
    const input = buildBannerInput(form, state);
    // Editing with nothing changed: no API call and no "Saved." message, just go back.
    if (promotion && skipIfUnchanged(input, buildBannerInput(formFromPromotion(promotion), state))) {
      goBack();
      return;
    }
    submittingRef.current = true;
    if (saveButtonRef.current) saveButtonRef.current.disabled = true;
    setSubmitting(true);
    setError('');
    setFieldErrors(null);
    try {
      if (promotion) {
        await updatePromotion(token, promotion.id, input);
        showSnackbar('Saved.', { variant: 'success' });
        goBack();
      } else {
        const { data } = await createPromotion(token, input);
        // The image needs the saved banner, so a new banner continues on its edit page.
        showSnackbar('Saved. Add the banner image below.', { variant: 'success' });
        navigate(`${LIST_PATH}/${data.id}/edit`, { replace: true });
      }
    } catch (err) {
      const fields = extractFieldErrors<PromotionFieldKey>(err);
      if (fields) {
        setFieldErrors(fields);
        setError('Fix the highlighted fields and try again.');
      } else {
        setError(err instanceof ApiRequestError ? err.message : 'Could not save banner.');
      }
    } finally {
      submittingRef.current = false;
      if (saveButtonRef.current) saveButtonRef.current.disabled = false;
      setSubmitting(false);
    }
  };

  const previewImage = promotion?.mediaImages?.[0]?.storageKey ?? null;
  const stateLabel = state ?? GLOBAL_LABEL;

  return (
    <div className="admin-page admin-page--wide">
      <title>{`${promotion ? 'Edit' : 'Add'} banner · CTA banners · MSD`}</title>
      <header className="page-head">
        <div>
          {createElement(
            'md-text-button',
            { href: listPathFor(state) },
            createElement('md-icon', { slot: 'icon', 'aria-hidden': 'true' }, 'arrow_back'),
            'All banners',
          )}
          <h1>
            {promotion ? 'Edit banner' : 'Add banner'} — {stateLabel}
          </h1>
        </div>
      </header>

      <div className="promo-form__panes">
        <aside className="panel promo-form__preview" aria-label="Preview">
          <h2>Preview</h2>
          <CtaBannerCard
            banner={{
              id: 'preview',
              title: form.title || 'Headline',
              description: form.description || null,
              buttonLabel: form.showButton ? form.buttonLabel || 'Button' : null,
              backgroundRole: form.backgroundRole,
              buttonRole: form.buttonRole,
              href: '#',
              image: previewImage,
            }}
          />
        </aside>

        <div className="promo-form__sections">
          <section className="panel form-grid form-grid--stack" aria-labelledby="promo-content">
            <h2 id="promo-content">Content</h2>
            <OutlinedTextField
              label="Headline"
              required
              maxLength={120}
              value={form.title}
              onInput={(e: Event) => set('title', (e.target as HTMLInputElement).value)}
              error={Boolean(fieldErrors?.title)}
              error-text={fieldErrors?.title}
            />
            <OutlinedTextField
              label="Subheadline"
              maxLength={300}
              value={form.description}
              onInput={(e: Event) => set('description', (e.target as HTMLInputElement).value)}
              error={Boolean(fieldErrors?.description)}
              error-text={fieldErrors?.description}
            />
          </section>

          <section className="panel form-grid form-grid--stack" aria-labelledby="promo-button">
            <h2 id="promo-button">Button</h2>
            <label>
              {createElement('md-checkbox', {
                checked: form.showButton,
                onChange: (e: ChangeEvent<HTMLElement & { checked: boolean }>) => set('showButton', e.currentTarget.checked),
              })}
              <span className="body-medium">Add a button</span>
            </label>
            {form.showButton && (
              <>
                <OutlinedTextField
                  label="Button label"
                  required
                  maxLength={40}
                  value={form.buttonLabel}
                  onInput={(e: Event) => set('buttonLabel', (e.target as HTMLInputElement).value)}
                  error={Boolean(fieldErrors?.buttonLabel)}
                  error-text={fieldErrors?.buttonLabel}
                />
                <RolePicker
                  legend="Button colour"
                  name="buttonRole"
                  roles={BANNER_BUTTON_ROLES}
                  value={form.buttonRole}
                  onChange={(role) => set('buttonRole', role)}
                />
                <OutlinedSelect
                  label="Button opens"
                  value={form.destinationKind}
                  onChange={(e: Event) => set('destinationKind', (e.target as HTMLSelectElement).value as BannerForm['destinationKind'])}
                >
                  <SelectOption value="ROUTE"><div slot="headline">A page</div></SelectOption>
                  <SelectOption value="CATEGORY"><div slot="headline">A category</div></SelectOption>
                  <SelectOption value="ITEM"><div slot="headline">A deal or product in {state ?? 'any state'}</div></SelectOption>
                </OutlinedSelect>

                {form.destinationKind === 'ROUTE' && (
                  <OutlinedSelect
                    label="Page"
                    value={form.destinationRoute}
                    onChange={(e: Event) => set('destinationRoute', (e.target as HTMLSelectElement).value)}
                    error={Boolean(fieldErrors?.destinationRoute)}
                  >
                    {PROMOTION_ROUTE_ALLOW_LIST.map((route) => (
                      <SelectOption key={route} value={route}>
                        <div slot="headline">{route}</div>
                      </SelectOption>
                    ))}
                  </OutlinedSelect>
                )}

                {form.destinationKind === 'CATEGORY' && (
                  <OutlinedSelect
                    label="Category"
                    value={form.categoryId}
                    onChange={(e: Event) => set('categoryId', (e.target as HTMLSelectElement).value)}
                    error={Boolean(fieldErrors?.categoryId)}
                  >
                    <SelectOption value=""><div slot="headline">Select a category</div></SelectOption>
                    {categories.map((c) => (
                      <SelectOption key={c.id} value={c.id}>
                        <div slot="headline">{c.name}</div>
                      </SelectOption>
                    ))}
                  </OutlinedSelect>
                )}

                {form.destinationKind === 'ITEM' && (
                  <>
                    {form.item && (
                      <p className="field-hint">
                        Opens: {form.item.type === 'deal' ? 'Deal' : 'Product'} “{form.item.title}”
                      </p>
                    )}
                    <StateItemPicker
                      token={token}
                      base="/promotions"
                      state={state}
                      pickLabel="Select"
                      pickedLabel="Selected"
                      excludeIds={form.item ? [form.item.id] : []}
                      onPick={(item: StateItem) => set('item', { type: item.type, id: item.id, title: item.title })}
                    />
                    {(fieldErrors?.dealId || fieldErrors?.productId) && (
                      <p className="error-state" role="alert">{fieldErrors?.dealId ?? fieldErrors?.productId}</p>
                    )}
                  </>
                )}
              </>
            )}
          </section>

          <section className="panel form-grid form-grid--stack" aria-labelledby="promo-look">
            <h2 id="promo-look">Look</h2>
            <RolePicker
              legend="Background colour"
              name="backgroundRole"
              roles={BANNER_COLOR_ROLES}
              value={form.backgroundRole}
              onChange={(role) => set('backgroundRole', role)}
            />
            <p className="field-hint">One image per banner.</p>
            {promotion ? (
              <MediaUploader
                entityType="promotion"
                entityId={promotion.id}
                existingImages={promotion.mediaImages ?? []}
                existingVideo={null}
                hideVideo
                token={token}
              />
            ) : (
              <p className="field-hint">Save the banner first, then add its image.</p>
            )}
          </section>

          <section className="panel form-grid form-grid--stack" aria-labelledby="promo-where">
            <h2 id="promo-where">Where and when</h2>
            <fieldset className="form-grid">
              <legend className="label-large">Show on</legend>
              {BANNER_SLOTS.map((slot) => (
                <label key={slot.value}>
                  {createElement('md-checkbox', {
                    checked: form.placements.includes(slot.value),
                    onChange: (e: ChangeEvent<HTMLElement & { checked: boolean }>) => toggleSlot(slot.value, e.currentTarget.checked),
                  })}
                  <span className="body-medium">{slot.label}</span>
                </label>
              ))}
              {fieldErrors?.placements && <p className="error-state" role="alert">{fieldErrors.placements}</p>}
            </fieldset>
            <OutlinedTextField
              label="Sort order"
              type="number"
              min="0"
              value={String(form.sortOrder)}
              onInput={(e: Event) => set('sortOrder', Number((e.target as HTMLInputElement).value) || 0)}
              error={Boolean(fieldErrors?.sortOrder)}
            />
            <OutlinedTextField
              label="Start date (optional)"
              type="date"
              value={form.startDate}
              onInput={(e: Event) => set('startDate', (e.target as HTMLInputElement).value)}
              error={Boolean(fieldErrors?.startDate)}
            />
            <OutlinedTextField
              label="End date (optional)"
              type="date"
              value={form.endDate}
              onInput={(e: Event) => set('endDate', (e.target as HTMLInputElement).value)}
              error={Boolean(fieldErrors?.endDate)}
              error-text={fieldErrors?.endDate}
            />
          </section>
        </div>
      </div>

      {error && <p className="error-state" role="alert">{error}</p>}
      <div className="form-actions">
        <TextButton onClick={goBack}>Cancel</TextButton>
        <FilledButton ref={saveButtonRef} onClick={submit} disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</FilledButton>
      </div>
    </div>
  );
}

export default PromotionFormPage;
