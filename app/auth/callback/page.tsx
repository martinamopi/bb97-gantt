"use client";

import { useEffect, useState } from "react";

export default function Callback() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("token");
    // On retire le token de l'URL tout de suite (historique, captures d'écran…)
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setError("Connexion annulée ou refusée par Trello.");
      return;
    }
    fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        if (r.ok) window.location.replace("/");
        else setError((await r.json().catch(() => null))?.error ?? "Connexion impossible.");
      })
      .catch(() => setError("Connexion impossible."));
  }, []);

  return (
    <main className="center">
      <div className="card">
        {error ? (
          <>
            <h1>Accès refusé</h1>
            <p>{error}</p>
            <a className="btn" href="/login">Réessayer</a>
          </>
        ) : (
          <p>Connexion en cours…</p>
        )}
      </div>
    </main>
  );
}
