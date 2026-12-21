import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  if (await readSession()) redirect("/");
  const { expired } = await searchParams;
  return (
    <main className="center">
      <div className="card">
        <div className="brand">
          <span className="brand-mark">A</span>
          <span>AMOPI · Planning BB97</span>
        </div>
        <h1>Connexion</h1>
        <p>Accès réservé aux membres du tableau Trello du projet.</p>
        {expired && <p className="warn">Ta session a expiré, reconnecte-toi.</p>}
        <a className="btn" href="/api/auth/login">Se connecter avec Trello</a>
      </div>
    </main>
  );
}
