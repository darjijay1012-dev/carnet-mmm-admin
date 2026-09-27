"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, MailWarning, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import {
  ADMIN_ROLES,
  AdminRole,
  AdminUserRow,
  CreateAdminUserInput,
  CreatedAdminUser,
  UpdateAdminUserInput,
  useAdminPermissionsCatalog,
  useCreateAdminUser,
  useUpdateAdminUser,
} from "@/lib/api/admin-users";

import { InviteLinkBox } from "./invite-link-box";
import { PermissionTree } from "./permission-tree";
import { expandPermissions, sameSet } from "./role-meta";

const inputCls =
  "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal disabled:opacity-60";
const labelCls = "block text-xs font-medium text-text-secondary mb-1.5";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminUserModal({
  editing,
  isSelf,
  onClose,
}: {
  /** null = create a new admin. */
  editing: AdminUserRow | null;
  /** The signed-in admin is editing their own row. */
  isSelf: boolean;
  onClose: () => void;
}) {
  const catalogQ = useAdminPermissionsCatalog();
  const catalog = useMemo(() => catalogQ.data?.catalog ?? [], [catalogQ.data]);
  const roles = useMemo(() => catalogQ.data?.roles ?? [], [catalogQ.data]);

  const create = useCreateAdminUser();
  const update = useUpdateAdminUser();

  const [name, setName] = useState(editing?.name ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [phone, setPhone] = useState(editing?.phone ?? "");
  const [role, setRole] = useState<AdminRole>(editing?.role ?? "Admin");
  const [password, setPassword] = useState("");
  const [sendInvite, setSendInvite] = useState(true);
  const [active, setActive] = useState(editing?.active ?? true);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  /** User has ticked/unticked or reset since the last role change. */
  const [permsTouched, setPermsTouched] = useState(false);
  const [created, setCreated] = useState<CreatedAdminUser | null>(null);

  const presetFor = (r: AdminRole) =>
    expandPermissions(roles.find((x) => x.name === r)?.permissions ?? [], catalog);

  // Seed the tree once the catalog arrives.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !catalogQ.data) return;
    seeded.current = true;
    const { catalog: cat, roles: rs } = catalogQ.data;
    if (editing) {
      setChecked(expandPermissions(editing.permissions, cat));
    } else {
      setChecked(expandPermissions(rs.find((x) => x.name === "Admin")?.permissions ?? [], cat));
    }
  }, [catalogQ.data, editing]);

  const isSuper = role === "Super Admin";
  const preset = useMemo(
    () => expandPermissions(roles.find((x) => x.name === role)?.permissions ?? [], catalog),
    [roles, catalog, role],
  );
  const isPreset = sameSet(checked, preset);
  const roleDescription = roles.find((x) => x.name === role)?.description;

  const changeRole = (next: AdminRole) => {
    if (next === role) return;
    if (!isSuper && !isPreset && catalog.length > 0) {
      const ok = window.confirm(
        `You've customised the permissions for this admin. Switching to "${next}" will replace them with that role's defaults. Continue?`,
      );
      if (!ok) return;
    }
    setRole(next);
    setChecked(presetFor(next));
    setPermsTouched(false);
  };

  const onPermsChange = (next: Set<string>) => {
    setChecked(next);
    setPermsTouched(true);
  };

  const resetToDefaults = () => {
    setChecked(new Set(preset));
    setPermsTouched(true);
  };

  const validate = (): boolean => {
    if (!name.trim()) return fail("Name is required");
    if (!EMAIL_RE.test(email.trim())) return fail("Enter a valid email address");
    if (password && password.length < 8) return fail("Password must be at least 8 characters");
    if (!isSuper && catalog.length > 0 && checked.size === 0) {
      return fail("Select at least one permission (or pick a role preset)");
    }
    return true;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    const body: CreateAdminUserInput = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      sendInvite: password ? sendInvite : true,
    };
    if (phone.trim()) body.phone = phone.trim();
    if (password) body.password = password;
    if (!isSuper && !isPreset) body.permissions = Array.from(checked);
    try {
      const res = await create.mutateAsync(body);
      toast.success(`${res.name} added`);
      setCreated(res);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't create admin");
    }
  };

  const handleUpdate = async (row: AdminUserRow) => {
    if (!validate()) return;
    const body: UpdateAdminUserInput = {};
    if (name.trim() !== row.name) body.name = name.trim();
    const nextEmail = email.trim().toLowerCase();
    if (nextEmail !== row.email.toLowerCase()) body.email = nextEmail;
    const nextPhone = phone.trim();
    if (nextPhone !== (row.phone ?? "")) body.phone = nextPhone || null;
    const roleChanged = role !== row.role;
    if (roleChanged) body.role = role;
    if (!isSuper && catalog.length > 0) {
      // Role change with untouched tree → backend applies the new preset.
      if (!(roleChanged && !permsTouched)) {
        const current = expandPermissions(row.permissions, catalog);
        if (roleChanged || !sameSet(checked, current)) {
          body.permissions = Array.from(checked);
        }
      }
    }
    if (password) body.password = password;
    if (active !== row.active) body.active = active;

    if (Object.keys(body).length === 0) {
      toast("No changes to save");
      onClose();
      return;
    }
    try {
      await update.mutateAsync({ id: row.id, body });
      toast.success(
        body.password || body.active === false
          ? `${name.trim()} updated and signed out of all devices`
          : `${name.trim()} updated`,
      );
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save changes");
    }
  };

  const busy = create.isPending || update.isPending;

  /* ─────────── Success panel after create ─────────── */
  if (created) {
    return (
      <ModalWrapper
        open
        onClose={onClose}
        title="Admin created"
        width="max-w-lg"
        footer={
          <button
            onClick={onClose}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5"
          >
            Done
          </button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-success flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-text-primary font-medium text-sm">
                {created.name} was added as {created.role}.
              </p>
              <p className="text-text-secondary text-sm mt-0.5">{created.email}</p>
            </div>
          </div>

          {created.inviteLink ? (
            created.emailSent ? (
              <div className="rounded-card bg-success-surface px-4 py-3 text-sm text-text-primary">
                An invite email with a set-password link was sent to{" "}
                <strong>{created.email}</strong>. The link expires in 72 hours.
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs text-text-secondary">
                    Show invite link
                  </summary>
                  <div className="mt-2">
                    <InviteLinkBox link={created.inviteLink} />
                  </div>
                </details>
              </div>
            ) : (
              <div className="rounded-card bg-warning-surface px-4 py-3 space-y-2">
                <div className="flex items-start gap-2 text-sm text-text-primary">
                  <MailWarning className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                  <span>
                    The invite email could not be sent. Share this set-password link with{" "}
                    <strong>{created.name}</strong> yourself — it expires in 72 hours.
                  </span>
                </div>
                <InviteLinkBox link={created.inviteLink} />
              </div>
            )
          ) : (
            <div className="rounded-card bg-surface-variant px-4 py-3 text-sm text-text-secondary">
              No invite was sent. {created.name} can sign in with the password you set.
            </div>
          )}
        </div>
      </ModalWrapper>
    );
  }

  /* ─────────── Create / edit form ─────────── */
  return (
    <ModalWrapper
      open
      onClose={onClose}
      title={editing ? `Edit ${editing.name}` : "Add Admin"}
      width="max-w-2xl"
      footer={
        <>
          <button
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
          >
            Cancel
          </button>
          <button
            onClick={() => (editing ? handleUpdate(editing) : handleCreate())}
            disabled={busy || catalogQ.isLoading}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-60 inline-flex items-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? "Saving…" : editing ? "Save changes" : "Create admin"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>
              Phone <span className="text-text-tertiary">(optional)</span>
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91…"
              className={inputCls}
            />
          </div>
        </div>

        {/* Role */}
        <div>
          <label className={labelCls}>Role</label>
          <select
            value={role}
            onChange={(e) => changeRole(e.target.value as AdminRole)}
            className={inputCls}
            disabled={isSelf}
            title={isSelf ? "You can't change your own role" : undefined}
          >
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {roleDescription && (
            <p className="text-xs text-text-tertiary mt-1.5">{roleDescription}</p>
          )}
          {isSelf && (
            <p className="text-xs text-text-tertiary mt-1">You can&apos;t change your own role.</p>
          )}
        </div>

        {/* Permissions */}
        <div>
          <p className={labelCls}>Permissions</p>
          {isSuper ? (
            <div className="flex items-center gap-2 rounded-card bg-primary-surface px-4 py-3 text-sm text-primary">
              <ShieldCheck className="w-4 h-4" />
              Full access — Super Admins can do everything, including managing other admins.
            </div>
          ) : catalogQ.isLoading ? (
            <div className="py-6 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading permissions…
            </div>
          ) : catalogQ.isError ? (
            <p className="text-sm text-error">
              Couldn&apos;t load the permission list: {(catalogQ.error as Error).message}
            </p>
          ) : (
            <PermissionTree
              catalog={catalog}
              checked={checked}
              onChange={onPermsChange}
              onReset={resetToDefaults}
              isPreset={isPreset}
            />
          )}
        </div>

        {/* Access */}
        {editing ? (
          <div className="space-y-4 pt-4 border-t border-divider">
            <div>
              <label className={labelCls}>
                Set new password <span className="text-text-tertiary">(optional)</span>
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep the current password"
                className={inputCls}
              />
              <p className="text-xs text-text-tertiary mt-1.5">
                Min 8 characters. Setting a password signs {isSelf ? "you" : "this admin"} out of
                every device.
              </p>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-text-primary">Active</p>
                <p className="text-xs text-text-tertiary">
                  {isSelf
                    ? "You can't deactivate your own account."
                    : "Disabled admins can't sign in and are signed out immediately."}
                </p>
              </div>
              <Switch
                checked={active}
                onChange={setActive}
                disabled={isSelf}
                label="Active"
                title={isSelf ? "You can't deactivate your own account" : undefined}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-4 border-t border-divider">
            <div>
              <label className={labelCls}>
                Set a password now <span className="text-text-tertiary">(optional)</span>
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to let them choose via the invite link"
                className={inputCls}
              />
            </div>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={password ? sendInvite : true}
                disabled={!password}
                onChange={(e) => setSendInvite(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#1C2951] cursor-pointer disabled:cursor-not-allowed"
              />
              <span>
                <span className="text-sm font-medium text-text-primary">Email an invite link</span>
                <span className="block text-xs text-text-tertiary">
                  {password
                    ? "Sends a set-password link (valid 72 hours) to their email."
                    : "Required when no password is set — they'll choose one from the link (valid 72 hours)."}
                </span>
              </span>
            </label>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
}

function fail(message: string): false {
  toast.error(message);
  return false;
}
