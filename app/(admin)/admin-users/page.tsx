"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Mail, Pencil, Plus, ShieldAlert, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchInput } from "@/components/shared/search-input";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { Switch } from "@/components/shared/switch";
import { AdminUserModal } from "@/components/features/admin-users/admin-user-modal";
import { InviteLinkBox } from "@/components/features/admin-users/invite-link-box";
import { roleStyle } from "@/components/features/admin-users/role-meta";
import { useAdminMe } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  ADMIN_ROLES,
  AdminRole,
  AdminUserRow,
  useAdminUsers,
  useDeleteAdminUser,
  useResendAdminInvitation,
  useToggleAdminUser,
} from "@/lib/api/admin-users";
import { formatDate } from "@/lib/utils/date";

const PAGE_SIZE = 20;

type StatusFilter = "all" | "active" | "disabled";

const selectCls =
  "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary";
const iconBtn =
  "w-11 h-11 inline-flex items-center justify-center rounded-lg text-text-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${formatDate(d)}, ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
}

function NotAllowed() {
  return (
    <div className="bg-surface rounded-card shadow-card">
      <EmptyState
        icon={ShieldAlert}
        title="Only the owner can manage staff logins"
        description="Ask the owner to add someone or to change what you can do."
        action={
          <Link
            href="/dashboard"
            className="inline-flex items-center border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
          >
            Back to home
          </Link>
        }
      />
    </div>
  );
}

export default function AdminUsersPage() {
  const me = useAdminMe();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [roleFilter, setRoleFilter] = useState<AdminRole | "All">("All");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [debouncedSearch, roleFilter, status]);

  const isSuperAdmin = me.data?.role === "Super Admin";
  const users = useAdminUsers({
    search: debouncedSearch,
    role: roleFilter,
    active: status === "all" ? undefined : status === "active",
    page,
    limit: PAGE_SIZE,
  });

  const toggle = useToggleAdminUser();
  const resend = useResendAdminInvitation();
  const remove = useDeleteAdminUser();

  const [modal, setModal] = useState<{ editing: AdminUserRow | null; nonce: number } | null>(null);
  const [deleting, setDeleting] = useState<AdminUserRow | null>(null);
  const [inviteShare, setInviteShare] = useState<{ name: string; link: string } | null>(null);

  const forbidden =
    (me.data && !isSuperAdmin) ||
    (users.error instanceof ApiError && users.error.status === 403);

  if (me.isLoading) {
    return (
      <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }
  if (forbidden) return <NotAllowed />;

  const rows = users.data?.data ?? [];
  const meta = users.data?.meta;
  const total = meta?.total ?? rows.length;
  const filtersActive = !!debouncedSearch.trim() || roleFilter !== "All" || status !== "all";

  const onToggle = async (user: AdminUserRow, next: boolean) => {
    try {
      await toggle.mutateAsync({ id: user.id, active: next });
      toast.success(
        next ? `${user.name} activated` : `${user.name} deactivated and signed out`,
      );
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  const onResend = async (user: AdminUserRow) => {
    try {
      const res = await resend.mutateAsync(user.id);
      if (res.emailSent) {
        toast.success(`Invitation sent again to ${user.email}`);
      } else if (res.inviteLink) {
        toast.error("The email didn't go. Send them the link yourself.");
        setInviteShare({ name: user.name, link: res.inviteLink });
      } else {
        toast.error("Couldn't send the invitation");
      }
    } catch (err) {
      toast.error((err as Error).message || "Couldn't send the invitation");
    }
  };

  const onDelete = async (user: AdminUserRow) => {
    try {
      await remove.mutateAsync(user.id);
      toast.success(`${user.name} deleted`);
      if (rows.length === 1 && page > 1) setPage((p) => p - 1);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't delete the login");
    }
  };

  const openCreate = () => setModal({ editing: null, nonce: Date.now() });
  const openEdit = (user: AdminUserRow) => setModal({ editing: user, nonce: Date.now() });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-text-secondary text-[12.5px]">
          {users.isLoading ? "Loading…" : `${total} admin user${total === 1 ? "" : "s"}`}
          {users.isFetching && !users.isLoading && (
            <Loader2 className="inline w-3 h-3 ml-2 animate-spin" />
          )}
        </p>
        <button
          onClick={openCreate}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add a person
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <div className="flex items-center gap-3 flex-wrap p-4 border-b border-divider">
          <SearchInput
            placeholder="Search name, email or phone…"
            value={search}
            onChange={setSearch}
            width="w-full sm:w-72"
          />
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as AdminRole | "All")}
            className={selectCls}
          >
            <option value="All">All roles</option>
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className={selectCls}
          >
            <option value="all">Everyone</option>
            <option value="active">Can sign in</option>
            <option value="disabled">Can't sign in</option>
          </select>
        </div>

        {users.isLoading ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading admins…
          </div>
        ) : users.isError ? (
          <EmptyState
            title="Couldn't load the staff logins"
            description={(users.error as Error).message}
            action={
              <button
                onClick={() => users.refetch()}
                className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
              >
                Retry
              </button>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtersActive ? "No admins match these filters" : "No admin users yet"}
            description={filtersActive ? "Try a different search, role or status." : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead>
                <tr className="bg-surface-variant border-b border-divider">
                  {["Admin", "Role", "Status", "Last login", "Actions"].map((h) => (
                    <th
                      key={h}
                      className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4 h-11"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => {
                  const style = roleStyle(user.role);
                  const isSelf = !!me.data && me.data.id === user.id;
                  const selfTip = "You can't do this to your own account";
                  const togglingThis =
                    toggle.isPending && toggle.variables?.id === user.id;
                  const resendingThis = resend.isPending && resend.variables === user.id;
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-divider last:border-b-0 h-[68px] hover:bg-surface-variant/20"
                    >
                      <td className="px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative flex-shrink-0">
                            {user.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={user.avatarUrl}
                                alt=""
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm bg-primary text-white">
                                {user.initials}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-surface ${
                                user.isOnline ? "bg-success" : "bg-text-tertiary/50"
                              }`}
                              title={user.isOnline ? "Online now" : "Offline"}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-text-primary font-medium text-sm truncate">
                              {user.name}
                              {isSelf && (
                                <span className="ml-2 text-xs font-medium text-text-tertiary">
                                  (you)
                                </span>
                              )}
                            </p>
                            <p className="text-text-tertiary text-xs truncate">{user.email}</p>
                            {user.phone && (
                              <p className="text-text-tertiary text-xs">{user.phone}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className="inline-flex px-3 py-1 rounded-pill text-xs font-medium whitespace-nowrap"
                            style={{ backgroundColor: style.bg, color: style.text }}
                          >
                            {user.role}
                          </span>
                          {user.customPermissions && (
                            <span className="text-xs text-accent-dark font-medium">
                              Own set of permissions
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex px-3 py-1 rounded-pill text-xs font-medium ${
                              user.active
                                ? "bg-success-surface text-success"
                                : "bg-surface-variant text-text-tertiary"
                            }`}
                          >
                            {user.active ? "Active" : "Disabled"}
                          </span>
                          {user.invitePending && (
                            <span className="inline-flex px-2.5 py-1 rounded-pill text-xs font-medium bg-warning-surface text-accent-dark">
                              Not joined yet
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 text-sm text-text-secondary whitespace-nowrap">
                        {formatDateTime(user.lastLoginAt)}
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(user)}
                            className={`${iconBtn} hover:bg-surface-variant hover:text-text-primary`}
                            title="Edit"
                            aria-label={`Edit ${user.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {user.invitePending && (
                            <button
                              onClick={() => onResend(user)}
                              disabled={resendingThis}
                              className={`${iconBtn} hover:bg-primary-surface hover:text-primary`}
                              title="Send the invitation again"
                              aria-label={`Resend invite to ${user.name}`}
                            >
                              {resendingThis ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Mail className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          <span className="px-1.5 inline-flex" title={isSelf ? selfTip : undefined}>
                            <Switch
                              checked={user.active}
                              onChange={(next) => onToggle(user, next)}
                              disabled={isSelf || togglingThis}
                              label={user.active ? `Deactivate ${user.name}` : `Activate ${user.name}`}
                              title={isSelf ? selfTip : user.active ? "Deactivate" : "Activate"}
                            />
                          </span>
                          <span title={isSelf ? selfTip : undefined} className="inline-flex">
                            <button
                              onClick={() => setDeleting(user)}
                              disabled={isSelf}
                              className={`${iconBtn} hover:bg-error-surface hover:text-error`}
                              title={isSelf ? selfTip : "Delete"}
                              aria-label={`Delete ${user.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && (meta.totalPages ?? 1) > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
            <span className="text-xs text-text-tertiary">
              Page {meta.page ?? page} of {meta.totalPages ?? 1} · {meta.total ?? 0} total
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= (meta.totalPages ?? 1)}
                className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <AdminUserModal
          key={modal.nonce}
          editing={modal.editing}
          isSelf={!!modal.editing && modal.editing.id === me.data?.id}
          onClose={() => setModal(null)}
        />
      )}

      <ConfirmDeleteModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void onDelete(deleting);
        }}
        itemName={deleting?.name ?? ""}
        itemType="admin user"
      />

      {inviteShare && (
        <ModalWrapper
          open
          onClose={() => setInviteShare(null)}
          title="Send them this link"
          width="max-w-lg"
        >
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">
              The invite email to <strong className="text-text-primary">{inviteShare.name}</strong>{" "}
              couldn&apos;t be delivered. Send them this set-password link yourself — it expires in
              72 hours.
            </p>
            <InviteLinkBox link={inviteShare.link} />
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}
