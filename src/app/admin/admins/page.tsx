import React from "react";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";
import AdminsManagerClient from "@/components/admin/AdminsManagerClient";

export const revalidate = 0;

export default async function AdminUsersPage() {
  const [admins, sessionAdmin] = await Promise.all([
    prisma.admin.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    getSessionAdmin(),
  ]);

  const formatted = admins.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <AdminsManagerClient
      initialAdmins={formatted}
      currentAdminId={sessionAdmin?.id || ""}
      currentAdminRole={sessionAdmin?.role || ""}
    />
  );
}
