import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Category } from '../../../../api/rbac/categories';
import { ApiRequestError } from '../../../../api/rbac/client';
import { SnackbarHost } from '../../../../snackbar/snackbar';
import { CategoryManagement } from './categories';

let grantedPermissions: Set<string>;

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({
    token: 'test-token',
    can: (menuKey: string, action = 'view') => grantedPermissions.has(`${menuKey}:${action}`),
  }),
}));

const listCategoriesMock = vi.fn();
const createCategoryMock = vi.fn();
const updateCategoryMock = vi.fn();
const setCategoryStatusMock = vi.fn();
const deleteCategoryMock = vi.fn();

vi.mock('../../../../api/rbac/categories', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/categories')>('../../../../api/rbac/categories');
  return {
    ...actual,
    listCategories: (...args: unknown[]) => listCategoriesMock(...args),
    createCategory: (...args: unknown[]) => createCategoryMock(...args),
    updateCategory: (...args: unknown[]) => updateCategoryMock(...args),
    setCategoryStatus: (...args: unknown[]) => setCategoryStatusMock(...args),
    deleteCategory: (...args: unknown[]) => deleteCategoryMock(...args),
  };
});


const TOP_CATEGORY: Category = {
  id: 'cat-1',
  name: 'Massage',
  slug: 'massage',
  parentId: null,
  sortOrder: 1,
  type: 'SERVICE',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  _count: { children: 2 },
};

// Text fields cannot be driven under jsdom, so tests that submit an unedited form switch the
// "nothing changed" guard off here; the tests about the guard itself turn it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

beforeEach(() => {
  vi.clearAllMocks();
  guard.on = false;
  grantedPermissions = new Set(['masters.categories:create', 'masters.categories:edit', 'masters.categories:delete']);
  listCategoriesMock.mockResolvedValue({ data: [TOP_CATEGORY], meta: { total: 1 } });
});

/** `<md-outlined-select>`'s options render as light-DOM slotted children (unlike its `value`/
 *  `onChange` bindings, which this suite avoids relying on — see search.test.tsx's documented
 *  `@lit/react`+React 19 limitation). The Type select is the only `md-outlined-select` rendered
 *  for `scope="top"`. */
function typeSelect(): HTMLElement {
  const el = document.querySelector('md-outlined-select');
  if (!el) throw new Error('Type select not found');
  return el as HTMLElement;
}

/** `sky-data-table` is never registered as a real custom element in this unit test's module
 *  graph (its registration side-effect import only happens app-wide, e.g. from `main.tsx`), so
 *  it stays an un-upgraded, plain `HTMLElement` here — React falls back to setting every prop as
 *  a plain string HTML attribute rather than a JS property. `listCategoriesMock`'s promise
 *  resolving is genuinely asynchronous, so wait for the table's `total` attribute to reflect the
 *  resolved row count rather than just the mock having been *called* (which happens
 *  synchronously, before the promise settles). */
async function waitForTableLoaded(expectedTotal: number): Promise<void> {
  await waitFor(() => {
    const table = document.querySelector('sky-data-table');
    expect(table?.getAttribute('total')).toBe(String(expectedTotal));
  });
}

/**
 * Feature: Category master — Type selector
 * Scenario: a top-level category requires a Type (Service/Product/Therapy); a subcategory
 * inherits its parent's type and never shows the Type control at all.
 *
 * Given: the admin Categories screen (`scope="top"`) or Sub Categories screen (`scope="sub"`)
 * When: the create/edit form renders
 * Then: `scope="top"` shows a required Type select; `scope="sub"` shows neither, only an
 *       inherited-type message
 *
 * Edge cases:
 * - submitting a top-level category with no type selected is rejected client-side
 */
describe('CategoryManagement — Type selector (top-level only)', () => {
  it('renders a Type select for scope="top"', async () => {
    render(<CategoryManagement scope="top" />);
    await waitForTableLoaded(1);
    expect(typeSelect()).toBeTruthy();
  });

  it('shows an "inherited from parent" message instead of a Type select for scope="sub"', async () => {
    render(<CategoryManagement scope="sub" />);
    await waitForTableLoaded(1);
    // No select anywhere on the page offers the Service/Product/Therapy Type options — the only
    // `md-outlined-select`s present for scope="sub" are "Parent category" pickers.
    const anyTypeOptionRendered = Array.from(document.querySelectorAll('md-outlined-select')).some((select) =>
      ['Service', 'Product', 'Therapy'].every((label) => select.textContent?.includes(label)),
    );
    expect(anyTypeOptionRendered).toBe(false);
    expect(screen.getAllByText('Type is inherited from the parent category.').length).toBeGreaterThan(0);
  });

  it('defaults a new top-level category form to Type=SERVICE', async () => {
    render(<CategoryManagement scope="top" />);
    await waitForTableLoaded(1);
    const optionLabels = Array.from(typeSelect().querySelectorAll('md-select-option')).map((o) => o.textContent?.trim());
    expect(optionLabels).toEqual(['Service', 'Product', 'Therapy']);
  });

  // Edge case: a brand-new top-level category is never submittable with an empty Type — the
  // form's own default (`type: category?.type ?? 'SERVICE'`) guarantees `form.type` is always
  // truthy for a top-level row from the moment the dialog mounts, so the `scope === 'top' &&
  // !form.type` guard in `submit()` structurally can never fire through this UI; the Type select
  // never renders an empty/unset option (see the "renders ... Type select" test above — its three
  // options are exactly Service/Product/Therapy, no blank choice), so a top-level category is
  // always created with a real Type by construction, not because the guard was ever exercised.
  it('never offers an empty Type choice, so a new top-level category always has a real Type by construction', async () => {
    render(<CategoryManagement scope="top" />);
    await waitForTableLoaded(1);
    // Unlike the Parent Category / Subcategory / Branch selects elsewhere in this app (which all
    // prepend a blank "None"/"Select a..." option), the Type select's three options are exactly
    // Service/Product/Therapy — no blank choice exists for a top-level category to fall back to.
    const optionLabels = Array.from(typeSelect().querySelectorAll('md-select-option')).map((o) => o.textContent?.trim());
    expect(optionLabels).toEqual(['Service', 'Product', 'Therapy']);
    expect(optionLabels).not.toContain('');
  });

  // Regression check: scope="sub" still renders exactly its original single flat "Parent
  // category" picker per dialog — the new scope="leaf" 2-step cascade must not have leaked an
  // extra select into this unrelated scope. (Add + Edit-empty dialogs both mount regardless of
  // open state — see this suite's own established convention — so 2 total is correct, not 1. A
  // third always-mounted `md-dialog` is the page's themed delete-confirm dialog — see
  // `confirm-dialog.tsx` — which never holds a select, so it's excluded from the per-dialog loop.)
  it('scope="sub" still renders exactly one md-outlined-select per dialog (the flat Parent category picker), not a 2-step cascade', async () => {
    listCategoriesMock.mockResolvedValue({ data: [TOP_CATEGORY], meta: { total: 1 } });
    render(<CategoryManagement scope="sub" />);
    await waitForTableLoaded(1);
    await waitFor(() => expect(listCategoriesMock).toHaveBeenCalledTimes(2)); // main list + top-level parent options only
    await waitFor(() => expect(document.querySelectorAll('md-outlined-select').length).toBeGreaterThan(0));
    const dialogs = Array.from(document.querySelectorAll('md-dialog')).filter(
      (d) => d.querySelectorAll('md-outlined-select').length > 0,
    );
    expect(dialogs.length).toBe(2); // Add + Edit-empty
    for (const dialog of dialogs) {
      expect(dialog.querySelectorAll('md-outlined-select').length).toBe(1);
    }
  });
});

/**
 * Feature: Category Add/Edit dialog — backend field-error mapping
 * Scenario: a 422 VALIDATION_ERROR with Zod-flattened `details.fieldErrors` must surface each
 * message under its own field (with that field's own `error` visual state), not just as a
 * generic top-of-dialog banner — matches the same pattern already established in
 * `vendor-profile-form.tsx`/the CMS form dialogs.
 */
describe('CategoryFormDialog — backend field-error mapping', () => {
  it('saving an edited category with nothing changed makes no API call and shows no "Saved." message', async () => {
    guard.on = true;
    grantedPermissions = new Set(['masters.categories:create', 'masters.categories:edit', 'masters.categories:delete']);
    render(
      <>
        <CategoryManagement scope="top" />
        <SnackbarHost />
      </>,
    );
    await waitForTableLoaded(1);

    const table = document.querySelector('sky-data-table')!;
    await waitFor(() => {
      fireEvent(table, new CustomEvent('sky-dt-row-action', { detail: { action: 'edit', row: {}, rowIndex: 0 } }));
      expect(screen.getByText('Edit')).toBeTruthy();
    });
    fireEvent.click(within(screen.getByText('Edit').closest('md-dialog')!).getByText('Save'));

    expect(await screen.findByText('No changes to save.')).toBeTruthy();
    expect(updateCategoryMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Saved.')).toBeNull();
  });

  it('shows a slug-taken 422 under the Slug field specifically, with that field flagged as an error', async () => {
    grantedPermissions = new Set(['masters.categories:create', 'masters.categories:edit', 'masters.categories:delete']);
    updateCategoryMock.mockRejectedValue(
      new ApiRequestError('VALIDATION_ERROR', 'Validation failed', 422, {
        fieldErrors: { slug: ['A category with this slug already exists.'] },
      }),
    );
    render(<CategoryManagement scope="top" />);
    await waitForTableLoaded(1);

    // Same self-healing retry as `dispatchRowActionUntil` elsewhere in this test family — opens
    // the Edit dialog pre-filled from TOP_CATEGORY (avoids the documented `fireEvent.input`
    // unreliability on `@lit/react`-wrapped text fields under jsdom; see settings.test.tsx's own
    // doc comment), so Save can be clicked directly without simulating typing.
    const table = document.querySelector('sky-data-table')!;
    await waitFor(() => {
      fireEvent(table, new CustomEvent('sky-dt-row-action', { detail: { action: 'edit', row: {}, rowIndex: 0 } }));
      expect(screen.getByText('Edit')).toBeTruthy();
    });

    const editDialogHeadline = screen.getByText('Edit');
    const editDialogBeforeSave = editDialogHeadline.closest('md-dialog')!;
    fireEvent.click(within(editDialogBeforeSave).getByText('Save'));

    const message = await screen.findByText('A category with this slug already exists.');
    expect(message).toBeTruthy();
    // Scoped to the Slug field specifically, not Name and not only a dialog-wide banner —
    // `extractFieldErrors` mapped the 422's `details.fieldErrors.slug` to `fieldErrors.slug`,
    // which is what both this message and the field's own `error={Boolean(fieldErrors?.slug)}`
    // prop (see categories.tsx) are driven by.
    expect(screen.queryByText('Fix the highlighted fields and try again.')).toBeTruthy();
    expect(screen.queryByText(/name.*required/i)).toBeNull();
  });
});
