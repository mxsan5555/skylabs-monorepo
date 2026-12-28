import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import '@material/web/checkbox/checkbox.js';
import type { PermissionScope } from '@skylabs-monorepo/shared-types';
import type { PermissionCatalogRow, Role } from '../../../../api/rbac/roles';
import { PermissionMatrix } from './permission-matrix';

const ROLE: Role = {
  id: 'role-admin',
  key: 'admin',
  name: 'Admin',
  description: 'Admin role',
  isSystem: true,
  isSuperAdmin: false,
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const catalog: PermissionCatalogRow[] = [
  {
    id: 'members',
    menuKey: 'members',
    title: 'Members',
    actions: [
      { action: 'view', key: 'members:view', permissionIds: ['perm-members-view'], label: 'View' },
      { action: 'create', key: 'members:create', permissionIds: ['perm-members-create'], label: 'Create' },
      { action: 'edit', key: 'members:edit', permissionIds: ['perm-members-edit'], label: 'Edit' },
      { action: 'delete', key: 'members:delete', permissionIds: [], label: null },
    ],
  },
  {
    id: 'audit-logs',
    menuKey: 'rbac.audit-logs',
    title: 'Logs',
    actions: [
      { action: 'view', key: 'rbac.audit-logs:view', permissionIds: ['perm-logs-view'], label: 'View' },
    ],
  },
  // Mirrors `content`'s real shape — one UI action backed by several real Permission ids
  // (msd-api aggregates the ~10 real `cms.*` keys this way) that must move atomically.
  {
    id: 'content',
    menuKey: 'cms, cms.blog.pages',
    title: 'Content',
    actions: [
      { action: 'view', key: 'cms:view, cms.blog.pages:view', permissionIds: ['perm-cms-view', 'perm-blog-view'], label: 'View' },
    ],
  },
];

const role = (key: string, name = 'Admin'): Role => ({ id: `role-${key}`, key, name }) as unknown as Role;

function renderMatrix(
  props: Partial<{ role: Role | null; permissions: ReadonlyMap<string, PermissionScope>; disabled: boolean }> = {},
) {
  const onPermissionToggle = vi.fn();
  render(
    <PermissionMatrix
      catalog={catalog}
      role={props.role === undefined ? role('admin') : props.role}
      permissions={props.permissions ?? new Map()}
      onPermissionToggle={onPermissionToggle}
      disabled={props.disabled}
    />,
  );
  return { onPermissionToggle };
}

type MdBox = HTMLElement & { checked: boolean; disabled: boolean };
type MdSelect = HTMLElement & { value: string; disabled: boolean };
/** The matrix cells are `md-checkbox` / `md-outlined-select` elements named by aria-label. */
const queryBox = (name: string) => document.querySelector<MdBox>(`md-checkbox[aria-label="${name}"]`);
const box = (name: string) => queryBox(name) as MdBox;
const scopeSelect = (name: string) => document.querySelector<MdSelect>(`md-outlined-select[aria-label="${name}"]`);
const toggle = (el: MdBox) => {
  el.checked = !el.checked;
  fireEvent.change(el);
};

/** P10-46: the matrix is one checkbox per V/C/E/D action per resource for the selected role. */
describe('PermissionMatrix', () => {
  it('shows a prompt instead of a table when no role is selected', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        // eslint-disable-next-line jsx-a11y/aria-role -- `role` here is PermissionMatrix's own
        // `Role | null` prop, not the DOM `role` attribute; the plugin can't tell custom
        // component props from native ones apart by name alone.
        role={null}
        permissions={new Map()}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(screen.getByText('Select a role to view and manage its permissions.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('renders one resource per row and one column per action plus Scope, using the shared data-table classes', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map()}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(screen.getByRole('rowheader', { name: 'Members' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'Logs' })).toBeTruthy();
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['Resource', 'V', 'C', 'E', 'D', 'Scope']);
    expect(document.querySelector('.perm-matrix-wrap table.perm-matrix')).toBeTruthy();
  });

  it('shows a dash, not a disabled checkbox, for an action the resource does not define', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map()}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(queryBox('Admin: Logs: Create')).toBeNull();
  });

  it('disables the checkbox when the backend has not created the permission record yet', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map()}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(box('Admin: Members: Delete').disabled).toBe(true);
  });

  it('checks a box when the permission is in the granted set, unchecked otherwise', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-members-view', 'ALL']])}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(box('Admin: Members: View').checked).toBe(true);
    expect(box('Admin: Members: Create').checked).toBe(false);
  });

  it('calls onPermissionToggle with the role, permissionId and the checked state', () => {
    const onPermissionToggle = vi.fn();
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map()}
        onPermissionToggle={onPermissionToggle}
      />,
    );
    toggle(box('Admin: Members: Create'));
    expect(onPermissionToggle).toHaveBeenCalledWith(ROLE.id, 'perm-members-create', true, 'ALL');
  });

  it('a resource backed by several real keys (Content) is checked only when every one of them is granted', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-cms-view', 'ALL']])}
        onPermissionToggle={vi.fn()}
      />,
    );
    // Only one of the two real keys behind Content: View is granted — still unchecked.
    expect(box('Admin: Content: View').checked).toBe(false);
  });

  it('toggling a resource backed by several real keys (Content) grants/revokes every one of them at once', () => {
    const onPermissionToggle = vi.fn();
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map()}
        onPermissionToggle={onPermissionToggle}
      />,
    );
    toggle(box('Admin: Content: View'));
    expect(onPermissionToggle).toHaveBeenCalledWith(ROLE.id, 'perm-cms-view', true, 'ALL');
    expect(onPermissionToggle).toHaveBeenCalledWith(ROLE.id, 'perm-blog-view', true, 'ALL');
    expect(onPermissionToggle).toHaveBeenCalledTimes(2);
  });

  it('disables every checkbox and select when disabled=true', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-logs-view', 'OWN']])}
        onPermissionToggle={vi.fn()}
        disabled
      />,
    );
    for (const cell of Array.from(document.querySelectorAll<MdBox>('md-checkbox'))) {
      expect(cell.disabled).toBe(true);
    }
    expect(scopeSelect('Admin: Logs: scope')?.hasAttribute('disabled')).toBe(true);
  });

  it('shows a fixed "All" label for a resource outside the OWN-scope allowlist, never an editable select', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-members-view', 'ALL']])}
        onPermissionToggle={vi.fn()}
      />,
    );
    expect(scopeSelect('Admin: Members: scope')).toBeNull();
    expect(screen.getAllByText('All').length).toBeGreaterThan(0);
  });

  it('offers an editable Own/All select for a resource on the OWN-scope allowlist (rbac.audit-logs:view)', () => {
    const onPermissionToggle = vi.fn();
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-logs-view', 'ALL']])}
        onPermissionToggle={onPermissionToggle}
      />,
    );
    const select = scopeSelect('Admin: Logs: scope') as MdSelect;
    expect(select).toBeTruthy();
    // Not upgraded here (only md-checkbox is registered), so `value` is a plain property we can set.
    Object.defineProperty(select, 'value', { configurable: true, writable: true, value: 'OWN' });
    fireEvent.change(select);
    expect(onPermissionToggle).toHaveBeenCalledWith(ROLE.id, 'perm-logs-view', true, 'OWN');
  });

  it('marks a checkbox that differs from the last-saved grant set as an unsaved change', () => {
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={new Map([['perm-members-view', 'ALL']])}
        savedPermissions={new Map()}
        onPermissionToggle={vi.fn()}
      />,
    );
    const cell = box('Admin: Members: View').closest('td');
    expect(cell?.className).toContain('perm-matrix__cell--dirty');
  });

  it('does not mark anything dirty when the draft matches the last-saved grant set', () => {
    const saved = new Map([['perm-members-view', 'ALL' as const]]);
    render(
      <PermissionMatrix
        catalog={catalog}
        role={ROLE}
        permissions={saved}
        savedPermissions={saved}
        onPermissionToggle={vi.fn()}
      />,
    );
    const cell = box('Admin: Members: View').closest('td');
    expect(cell?.className).toBeFalsy();
  });
});
