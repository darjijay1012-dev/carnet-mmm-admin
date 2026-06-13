"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, UserX, UserCheck, Plus, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { EmptyState } from "@/components/shared/empty-state";
import { useAdminMe } from "@/lib/api/auth";
import {
  AdminRole,
  AdminUserDraft,
  AdminUserRow,
  useAdminUsers,
  useCreateAdminUser,
  useToggleAdminUser,
  useUpdateAdminUser,
} from "@/lib/api/admin-users";
import { formatDate } from "@/lib/utils/date";

const ROLE_LABELS: Record<AdminRole, string> = {
  "Super Admin": "Super Admin",
  Admin: "Admin",
  "Delivery Agent": "Delivery Agent",
};

const ROLE_STYLE: Record<AdminRole, { bg: string; text: string }> = {
  "Super Admin": { bg: "#1C2951", text: "#FFFFFF" },
  Admin: { bg: "#EBF0FF", text: "#1C2951" },
  "Delivery Agent": { bg: "#FFF3D6", text: "#E8A020" },
};

function ToggleButton({ user }: { user: AdminUserRow }) {
  const toggle = useToggleAdminUser();
  const disabled = user.role === "Super Admin";
  const onClick = async () => {
    try {
      await toggle.mutateAsync({ id: user.id, active: !user.active });
      toast.success(`${user.name} ${user.active ? "deactivated" : "activated"}`);
    } catch (err) {
      toast.error((err as Error).message || "Failed");
    }
  };
  if (disabled) return null;
  return (
    <button
      onClick={onClick}
      disabled={toggle.isPending}
      className={`p-1.5 rounded-lg transition-colors ${
        user.active
          ? "hover:bg-error-surface text-text-tertiary hover:text-error"
          : "hover:bg-success-surface text-text-tertiary hover:text-success"
      } disabled:opacity-50`}
      title={user.active ? "Deactivate" : "Reactivate"}
    >
      {user.active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
    </button>
  );
}

function AdminUserModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: AdminUserRow | null;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<AdminRole>("Admin");
  const [active, setActive] = useState(true);

  const create = useCreateAdminUser();
  const update = useUpdateAdminUser(editing?.id ?? "");

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setEmail(editing?.email ?? "");
      setPassword("");
      setPhone(editing?.phone ?? "");
      setRole(editing?.role ?? "Admin");
      setActive(editing?.active ?? true);
    }
  }, [open, editing]);

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm w-full focus:outline-none focus:border-primary";

  const handleSave = async () => {
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    if (!editing && !password) {
      toast.error("Password is required for new admins");
      return;
    }
    const draft: AdminUserDraft = {
      name: name.trim(),
      email: email.trim(),
      password: password || undefined,
      phone: phone.trim() || undefined,
      role,
      active,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Admin updated");
      } else {
        await create.mutateAsync(draft);
        toast.success("Admin created");
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  };

  const busy = create.isPending || update.isPending;

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${editing.name}` : "Add Admin"}
      width="max-w-md"
      footer={
        <>
          <button
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={busy}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Password {editing && <span className="text-text-tertiary">(leave blank to keep)</span>}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className={inputCls}
            disabled={editing?.role === "Super Admin"}
          >
            {Object.entries(ROLE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-divider">
          <span className="text-sm font-medium text-text-primary">Active</span>
          <div
            onClick={() => setActive(!active)}
            className={`relative w-10 h-5 rounded-pill transition-colors ${
              active ? "bg-accent" : "bg-surface-variant border border-divider"
            }`}
          >
            <div
              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                active ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </div>
        </label>
      </div>
    </ModalWrapper>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AdminUsersPage() {
  const router = useRouter();
  const users = useAdminUsers();
  const me = useAdminMe();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);

  const list = users.data ?? [];

  useEffect(() => {
    if (me.data && me.data.role !== "Super Admin") {
      toast.error("Only Super Admin can access Admin Users");
      router.replace("/dashboard");
    }
  }, [me.data, router]);

  if (me.isLoading || (me.data && me.data.role !== "Super Admin")) {
    return (
      <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <p className="text-text-secondary text-[12.5px]">
          {list.length} admin users · Super Admin cannot be deactivated
        </p>
        <button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Admin
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {users.isLoading ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading admins…
          </div>
        ) : list.length === 0 ? (
          <EmptyState title="No admin users" />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-surface-variant border-b border-divider">
                {["Admin", "Email", "Role", "Last Active", "Status", "Actions"].map((h) => (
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
              {list.map((user) => {
                const style = ROLE_STYLE[user.role] ?? ROLE_STYLE.Admin;
                return (
                  <tr
                    key={user.id}
                    className="border-b border-divider h-[64px] hover:bg-surface-variant/20"
                  >
                    <td className="px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-sm bg-primary text-white">
                          {initials(user.name)}
                        </div>
                        <div>
                          <p className="text-text-primary font-medium text-sm">{user.name}</p>
                          {user.role === "Super Admin" && (
                            <p className="text-text-tertiary text-xs">Owner</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-sm text-text-secondary">{user.email}</td>
                    <td className="px-4">
                      <span
                        className="inline-flex px-3 py-1 rounded-pill text-xs font-medium"
                        style={{ backgroundColor: style.bg, color: style.text }}
                      >
                        {ROLE_LABELS[user.role] ?? user.role}
                      </span>
                    </td>
                    <td className="px-4 text-sm text-text-secondary">
                      {user.lastActive ? formatDate(user.lastActive) : "—"}
                    </td>
                    <td className="px-4">
                      <span
                        className="inline-flex px-3 py-1 rounded-pill text-xs font-medium"
                        style={
                          user.active
                            ? { backgroundColor: "#E8F5EE", color: "#2D9B4E" }
                            : { backgroundColor: "#EEEDF0", color: "#9298A8" }
                        }
                      >
                        {user.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditing(user);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-surface-variant text-text-tertiary hover:text-text-primary"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <ToggleButton user={user} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <AdminUserModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
    </div>
  );
}
