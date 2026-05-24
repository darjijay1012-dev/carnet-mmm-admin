"use client";

import { useState } from "react";
import { Pencil, UserX, UserCheck, Plus } from "lucide-react";

interface AdminUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: "Super Admin" | "Admin" | "Delivery Agent";
  lastActive: string;
  isOnline: boolean;
  active: boolean;
}

const mockAdminUsers: AdminUser[] = [
  { id: "AU001", name: "Murtuza Valikarimwala", initials: "MV", email: "murtuza@husenistore.in", role: "Super Admin", lastActive: "Online now", isOnline: true, active: true },
  { id: "AU002", name: "Zoya Merchant", initials: "ZM", email: "zoya@husenistore.in", role: "Admin", lastActive: "2 hours ago", isOnline: false, active: true },
  { id: "AU003", name: "Arif Shaikh", initials: "AS", email: "arif@husenistore.in", role: "Delivery Agent", lastActive: "Yesterday", isOnline: false, active: true },
];

const ROLE_STYLE: Record<string, { bg: string; text: string }> = {
  "Super Admin": { bg: "#1C2951", text: "#FFFFFF" },
  "Admin":       { bg: "#EBF0FF", text: "#1C2951" },
  "Delivery Agent": { bg: "#EEEDF0", text: "#4F5369" },
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState(mockAdminUsers);

  const toggleActive = (id: string) => {
    setUsers(users.map((u) => u.id === id ? { ...u, active: !u.active } : u));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4" style={{ marginTop: -8 }}>
        <p className="text-text-secondary" style={{ fontSize: 12.5 }}>
          {users.length} admin users · Super Admin cannot be deactivated
        </p>
        <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2">
          <Plus className="w-3.5 h-3.5" />
          Add Admin
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-variant border-b border-divider">
                {["Admin", "Email", "Role", "Last Active", "Status", "Actions"].map((h) => (
                  <th key={h} className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4 h-11">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const roleStyle = ROLE_STYLE[user.role];
                return (
                  <tr key={user.id} className="border-b border-divider h-[64px] hover:bg-surface-variant/20 transition-colors">
                    <td className="px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-sm"
                          style={{ backgroundColor: "#1C2951", color: "#FFFFFF" }}
                        >
                          {user.initials}
                        </div>
                        <div>
                          <p className="text-text-primary font-medium text-sm">{user.name}</p>
                          {user.id === "AU001" && (
                            <p className="text-text-tertiary text-xs">Owner</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-sm text-text-secondary">{user.email}</td>
                    <td className="px-4">
                      <span
                        className="inline-flex px-3 py-1 rounded-pill text-xs font-medium"
                        style={{ backgroundColor: roleStyle.bg, color: roleStyle.text }}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-2">
                        {user.isOnline && (
                          <span className="w-2 h-2 rounded-full bg-success flex-shrink-0" />
                        )}
                        <span className={`text-sm ${user.isOnline ? "text-success font-medium" : "text-text-secondary"}`}>
                          {user.lastActive}
                        </span>
                      </div>
                    </td>
                    <td className="px-4">
                      <span
                        className="inline-flex px-3 py-1 rounded-pill text-xs font-medium"
                        style={user.active
                          ? { backgroundColor: "#E8F5EE", color: "#2D9B4E" }
                          : { backgroundColor: "#EEEDF0", color: "#9298A8" }
                        }
                      >
                        {user.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-1">
                        <button className="p-1.5 rounded-lg hover:bg-surface-variant text-text-tertiary hover:text-text-primary transition-colors">
                          <Pencil className="w-4 h-4" />
                        </button>
                        {user.id !== "AU001" && (
                          <button
                            onClick={() => toggleActive(user.id)}
                            className={`p-1.5 rounded-lg transition-colors ${user.active
                              ? "hover:bg-error-surface text-text-tertiary hover:text-error"
                              : "hover:bg-success-surface text-text-tertiary hover:text-success"
                            }`}
                          >
                            {user.active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
