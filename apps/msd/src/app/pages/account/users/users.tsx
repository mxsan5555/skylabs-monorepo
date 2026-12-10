import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { OutlinedSelect, SelectOption, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import type { UserStatus } from '@skylabs-monorepo/shared-types';
import { getUserSummary, listUsers, type UserRecord, type UserSummary } from '../../../../api/rbac/users';
import { StatTile } from '../../../components/stat-tile/stat-tile';
import { listRoles, type Role } from '../../../../api/rbac/roles';
import { ApiRequestError } from '../../../../api/rbac/client';
import { UserList } from './user-list';
import { CreateUserDialog } from './create-user-dialog';

interface UserTableParams {
  page: number;
  pageSize: number;
  search: string;
}

const DEFAULT_PARAMS: UserTableParams = { page: 1, pageSize: 20, search: '' };

/** Account statuses a user can have, in filter order. */
const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'blocked', label: 'Blocked' },
];

/**
 * User directory (`/account/administration/users`, `rbac.users:view`) — list only;
 * each row opens that user's own full page (`/account/administration/users/:userId`, see
 * `user-detail-page.tsx`), same List -> Details split as Member Management and Customer
 * Management. Lists every account the caller may see (`user.service.ts#listUsers`); only rows
 * flagged `manageable` open the staff page, and the backend still rejects edits to any other
 * account. Role, status and search are all applied server-side.
 *
 * List page/pageSize/search/role are all mirrored into the URL
 * (`?page=&pageSize=&search=&role=`) — same reason as `customers.tsx` — the browser's Back
 * button restores this exact querystring after a staff member's detail page has fully unmounted
 * this component.
 */
export function UserManagement() {
  const { token, can } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canCreate = can('rbac.users', 'create');
  const canAssign = can('rbac.users', 'assign');

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [summary, setSummary] = useState<UserSummary | null>(null);
  const searchRef = useRef<HTMLElement>(null);

  const params = useMemo<UserTableParams>(
    () => ({
      page: Number(searchParams.get('page')) || DEFAULT_PARAMS.page,
      pageSize: Number(searchParams.get('pageSize')) || DEFAULT_PARAMS.pageSize,
      search: searchParams.get('search') ?? DEFAULT_PARAMS.search,
    }),
    [searchParams],
  );
  /** '' = All. Superadmin itself is never offered here — that role is excluded from this list
   *  server-side (see `user.service.ts#listUsers`'s own doc comment), so filtering by it would
   *  always return zero rows. */
  const roleFilter = searchParams.get('role') ?? '';
  const statusParam = searchParams.get('status') ?? '';
  const statusFilter = (STATUS_OPTIONS.some((o) => o.value === statusParam) ? statusParam : '') as UserStatus | '';

  const setParams = useCallback(
    (next: UserTableParams) => {
      setSearchParams(
        (prev) => {
          const usp = new URLSearchParams(prev);
          usp.set('page', String(next.page));
          usp.set('pageSize', String(next.pageSize));
          if (next.search) usp.set('search', next.search);
          else usp.delete('search');
          return usp;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setRoleFilter = useCallback(
    (role: string) => {
      setSearchParams(
        (prev) => {
          const usp = new URLSearchParams(prev);
          if (role) usp.set('role', role);
          else usp.delete('role');
          usp.set('page', '1');
          return usp;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setStatusFilter = useCallback(
    (status: string) => {
      setSearchParams(
        (prev) => {
          const usp = new URLSearchParams(prev);
          if (status) usp.set('status', status);
          else usp.delete('status');
          usp.set('page', '1');
          return usp;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const { data, meta } = await listUsers(token, {
        page: params.page,
        pageSize: params.pageSize,
        search: params.search || undefined,
        roleKey: roleFilter || undefined,
        status: statusFilter || undefined,
      });
      setUsers(data);
      setTotal(meta?.total ?? data.length);
    } catch (err) {
      setListError(err instanceof ApiRequestError ? err.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [token, params, roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Real counts from the server; a failure just leaves the summary row out.
  const loadSummary = useCallback(() => {
    getUserSummary(token)
      .then(({ data }) => setSummary(data))
      .catch(() => setSummary(null));
  }, [token]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // The toolbar search: Enter searches, the field's clear button shows everyone again.
  useEffect(() => {
    const el = searchRef.current as (HTMLElement & { value?: string }) | null;
    if (!el) return;
    const submit = (e: Event) => setParams({ ...params, page: 1, search: (e as CustomEvent<{ value: string }>).detail.value });
    const input = () => {
      if (!el.value && params.search) setParams({ ...params, page: 1, search: '' });
    };
    el.addEventListener('sky-submit', submit);
    el.addEventListener('input', input);
    return () => {
      el.removeEventListener('sky-submit', submit);
      el.removeEventListener('input', input);
    };
  }, [params, setParams]);

  const hasFilters = Boolean(roleFilter || statusFilter || params.search);
  const clearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const usp = new URLSearchParams(prev);
        ['role', 'status', 'search'].forEach((k) => usp.delete(k));
        usp.set('page', '1');
        return usp;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  useEffect(() => {
    listRoles(token)
      .then(({ data }) => setAllRoles(data))
      .catch(() => setAllRoles([]));
  }, [token]);

  // Each row opens the page that owns it: staff on the staff page, vendors on All Vendors,
  // customers on Customers. Those pages enforce their own permissions; accounts with no page
  // here (Super Admin) are not clickable.
  const openUser = useCallback(
    (id: string) => {
      const user = users.find((u) => u.id === id);
      if (!user) return;
      if (user.manageable) navigate(`/account/administration/users/${id}`);
      else if (user.vendorId) navigate(`/account/vendors/${user.vendorId}`);
      else if (user.roles.some((r) => r.key === 'customer')) navigate(`/account/customers/${id}`);
    },
    [navigate, users],
  );

  return (
    <div className="admin-page admin-page--wide">
      <title>User Management · MSD</title>
      <header className="page-head">
        <div>
          <h1>User Management</h1>
          <p>Manage everyone who has an account on MSD: staff, vendors and customers.</p>
        </div>
        <div className="page-head__actions">
          {canAssign && <Link to="/account/administration/role-conflicts">Role Conflicts</Link>}
          {canCreate && (
            <CreateUserDialog
              roles={allRoles}
              onCreated={() => {
                loadUsers();
                loadSummary();
              }}
            />
          )}
        </div>
      </header>

      {summary && (
        <ul className="dashboard-stats user-summary" aria-label="User summary">
          <li><StatTile icon="group" value={String(summary.total)} label="Total users" /></li>
          <li><StatTile icon="check_circle" value={String(summary.active)} label="Active" /></li>
          <li><StatTile icon="pause_circle" value={String(summary.inactive)} label="Inactive" /></li>
          <li><StatTile icon="block" value={String(summary.blocked)} label="Blocked" /></li>
        </ul>
      )}

      <div className="user-toolbar" role="group" aria-label="Search and filters">
        <div className="user-toolbar__search" role="search">
        <sky-action-field
          ref={searchRef as RefObject<HTMLElement>}
          variant="outlined"
          dense
          clearable
          clear-label="Clear search"
          icon="search"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          label="Search users"
          placeholder="Name, email or phone"
          value={params.search}
        />
        </div>
        <OutlinedSelect label="Role" value={roleFilter} onChange={(e: Event) => setRoleFilter((e.target as HTMLSelectElement).value)}>
          <SelectOption value="">
            <div slot="headline">All roles</div>
          </SelectOption>
          {allRoles.map((r) => (
            <SelectOption key={r.id} value={r.key}>
              <div slot="headline">{r.name}</div>
            </SelectOption>
          ))}
        </OutlinedSelect>
        <OutlinedSelect label="Account status" value={statusFilter} onChange={(e: Event) => setStatusFilter((e.target as HTMLSelectElement).value)}>
          <SelectOption value="">
            <div slot="headline">All statuses</div>
          </SelectOption>
          {STATUS_OPTIONS.map((o) => (
            <SelectOption key={o.value} value={o.value}>
              <div slot="headline">{o.label}</div>
            </SelectOption>
          ))}
        </OutlinedSelect>
        {hasFilters && <TextButton onClick={clearFilters}>Clear filters</TextButton>}
      </div>

      {listError && <p className="error-state" role="alert">{listError}</p>}
      {!loading && !listError && users.length === 0 && (
        <p className="empty-state" role="status">
          {hasFilters ? 'No users match these filters. Try a different search or clear the filters.' : 'There are no users yet.'}
        </p>
      )}
      <UserList
        users={users}
        total={total}
        page={params.page}
        pageSize={params.pageSize}
        loading={loading}
        onSelect={openUser}
        onParamsChange={setParams}
        showSearch={false}
      />
    </div>
  );
}

export default UserManagement;
