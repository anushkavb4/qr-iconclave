"use client";

import { useEffect, useState } from "react";
import type { Registration } from "@/lib/storage";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [rows, setRows] = useState<Registration[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function fetchRows(pw: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/registrations", {
        headers: { "x-admin-password": pw },
        cache: "no-store",
      });
      if (res.status === 401) {
        setError("Wrong password.");
        setToken(null);
        return;
      }
      if (!res.ok) throw new Error("Failed to load");
      const data = (await res.json()) as { registrations: Registration[] };
      setRows(data.registrations);
      setToken(pw);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    const id = setInterval(() => fetchRows(token), 5000);
    return () => clearInterval(id);
  }, [token]);

  function downloadCsv() {
    const header = "id,name,phone,eventName,createdAt\n";
    const body = rows
      .map((r) =>
        [r.id, r.name, r.phone, r.eventName, r.createdAt]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iconclave-registrations-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!token) {
    return (
      <main className="page">
        <div className="card">
          <h1>Admin</h1>
          <p className="subtitle">Enter the admin password to view registrations.</p>
          {error && <div className="error">{error}</div>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchRows(password);
            }}
          >
            <div className="field">
              <label htmlFor="pw">Password</label>
              <input
                id="pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? "Checking…" : "Unlock"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="page" style={{ maxWidth: 900 }}>
      <div className="card">
        <div className="toolbar">
          <h1 style={{ margin: 0 }}>Registrations</h1>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span className="count">{rows.length} total</span>
            <button
              type="button"
              className="secondary"
              onClick={downloadCsv}
              disabled={rows.length === 0}
            >
              Download CSV
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="subtitle">No registrations yet. Auto-refreshes every 5s.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Event</th>
                  <th>Registered at</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{r.name}</td>
                    <td>{r.phone}</td>
                    <td>{r.eventName || "—"}</td>
                    <td>{new Date(r.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
