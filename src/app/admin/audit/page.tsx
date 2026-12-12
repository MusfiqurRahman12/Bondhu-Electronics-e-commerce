import React from "react";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
        <ShieldAlert className="w-10 h-10 text-bre-red mx-auto" />
        <h1 className="font-display font-bold text-lg text-bre-ink">Super Admin Access Only</h1>
        <p className="text-xs text-bre-muted">Audit logs are restricted to the Super Admin.</p>
      </div>
    );
  }

  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Activity & Audit Logs</h1>
        <p className="text-xs text-bre-muted">
          Track all Admin & Manager actions across products, sliders, orders, and staff permissions.
        </p>
      </div>

      <div className="bg-white border border-bre-border rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-bre-surface border-b border-bre-border text-bre-muted">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
              <th className="text-left px-4 py-3 font-semibold">Actor</th>
              <th className="text-left px-4 py-3 font-semibold">Action</th>
              <th className="text-left px-4 py-3 font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bre-border">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-bre-muted">
                  No audit events recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 text-bre-muted whitespace-nowrap tabular-nums">
                    {log.createdAt.toLocaleString("en-GB")}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-semibold text-bre-ink">{log.actorName}</span>{" "}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-bre-surface border border-bre-border font-bold">
                      {log.actorRole}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-bre-blue">{log.action}</td>
                  <td className="px-4 py-2.5 text-bre-muted">{log.details || log.entityId}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
