"use client";

import React, { useState } from "react";
import {
  Plus,
  ShieldCheck,
  X,
  Loader2,
  Edit2,
  Trash2,
  AlertTriangle,
} from "lucide-react";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export default function AdminsManagerClient({
  initialAdmins,
  currentAdminId,
  currentAdminRole,
}: {
  initialAdmins: AdminUser[];
  currentAdminId: string;
  currentAdminRole: string;
}) {
  const [admins, setAdmins] = useState<AdminUser[]>(initialAdmins);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "staff",
  });

  const isSuperadmin = currentAdminRole === "superadmin";

  const openCreateModal = () => {
    setEditingAdmin(null);
    setErrorMsg("");
    setFormData({ name: "", email: "", password: "", role: "staff" });
    setModalOpen(true);
  };

  const openEditModal = (admin: AdminUser) => {
    setEditingAdmin(admin);
    setErrorMsg("");
    setFormData({
      name: admin.name,
      email: admin.email,
      password: "",
      role: admin.role,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      if (editingAdmin) {
        const res = await fetch(`/api/admins/${editingAdmin.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (res.ok) {
          setAdmins((prev) =>
            prev.map((a) => (a.id === editingAdmin.id ? data.admin : a))
          );
          setModalOpen(false);
        } else {
          setErrorMsg(data.error || "Failed to update admin");
        }
      } else {
        const res = await fetch("/api/admins", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (res.ok) {
          setAdmins((prev) => [...prev, data.admin]);
          setModalOpen(false);
          setFormData({ name: "", email: "", password: "", role: "staff" });
        } else {
          setErrorMsg(data.error || "Failed to create admin");
        }
      }
    } catch {
      setErrorMsg("Network error.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admins/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setAdmins((prev) => prev.filter((a) => a.id !== deleteTarget.id));
        setDeleteTarget(null);
      } else {
        setErrorMsg(data.error || "Failed to delete admin");
      }
    } catch {
      setErrorMsg("Network error while deleting admin.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#232c57]">
            Authorized Admin Accounts
          </h1>
          <p className="text-xs text-[#818090] mt-1">
            Manage staff credentials and roles for the Layali Kerala administration portal.
          </p>
        </div>
        {isSuperadmin && (
          <button
            onClick={openCreateModal}
            className="btn-theme text-xs py-2 px-4 flex items-center gap-1.5 self-start"
          >
            <Plus className="w-4 h-4" /> Add Admin User
          </button>
        )}
      </div>

      {errorMsg && !modalOpen && !deleteTarget && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F3F6FD] text-[#232c57] font-bold uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-6">Staff Name</th>
                <th className="py-3.5 px-6">Email Address</th>
                <th className="py-3.5 px-6">Assigned Role</th>
                <th className="py-3.5 px-6">Account Created</th>
                <th className="py-3.5 px-6">Status</th>
                {isSuperadmin && (
                  <th className="py-3.5 px-6 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[#1E293B]">
              {admins.map((admin) => {
                const isSelf = admin.id === currentAdminId;
                return (
                  <tr key={admin.id} className="hover:bg-gray-50 transition">
                    <td className="py-4 px-6 font-bold text-sm text-[#232c57]">
                      <div className="flex items-center gap-2">
                        <span>{admin.name}</span>
                        {isSelf && (
                          <span className="text-[10px] font-semibold bg-[#F79837]/15 text-[#F79837] px-2 py-0.5 rounded-full">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 font-medium text-gray-700">
                      {admin.email}
                    </td>
                    <td className="py-4 px-6">
                      <span className="bg-[#232c57]/10 text-[#232c57] font-bold text-[11px] px-2.5 py-0.5 rounded-full capitalize">
                        {admin.role}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-gray-500">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-green-600 font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Active
                      </span>
                    </td>
                    {isSuperadmin && (
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(admin)}
                            className="p-1.5 text-[#232c57] hover:bg-[#F3F6FD] rounded-lg transition"
                            title="Edit Admin"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => {
                                setErrorMsg("");
                                setDeleteTarget(admin);
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Delete Admin"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Admin Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-heading text-lg font-bold text-[#232c57]">
                {editingAdmin ? "Edit Admin Account" : "Create Admin Account"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 rounded text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Travel Operations Manager"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="staff@layalikerala.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  {editingAdmin
                    ? "New Password (leave blank to keep current)"
                    : "Password *"}
                </label>
                <input
                  type="password"
                  required={!editingAdmin}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-[#232c57] bg-white"
                >
                  <option value="staff">Staff (View &amp; update enquiries)</option>
                  <option value="manager">Manager (Manage packages &amp; content)</option>
                  <option value="superadmin">Superadmin (Full system privileges)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-theme-outline text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-theme text-xs py-1.5 px-5 flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingAdmin ? "Save Changes" : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-50 text-red-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-[#232c57]">
                  Delete Admin Account?
                </h3>
                <p className="text-xs text-[#818090] mt-1 leading-relaxed">
                  Are you sure you want to remove{" "}
                  <strong className="text-[#232c57]">{deleteTarget.name}</strong> (
                  {deleteTarget.email})? They will immediately lose access to the admin panel.
                </p>
              </div>
            </div>
            {errorMsg && (
              <div className="p-2.5 bg-red-50 text-red-600 rounded text-xs">
                {errorMsg}
              </div>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-theme-outline text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 px-4 rounded-lg transition flex items-center gap-1.5"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete Admin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
