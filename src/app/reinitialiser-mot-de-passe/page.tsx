"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [sessionReady, setSessionReady] = useState(!isSupabaseConfigured());
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState(
    isSupabaseConfigured() ? "" : "La connexion à Supabase n’est pas configurée.",
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }

    let active = true;
    const resolveResetSession = async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      } else if (tokenHash && type === "recovery") {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        if (error) throw error;
      } else {
        const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        }
      }

      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (active) setHasSession(Boolean(data.session));
    };

    void resolveResetSession()
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Le lien de réinitialisation est invalide.",
          );
        }
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updatePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");
    if (password.length < 8) {
      setErrorMessage("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (password !== confirmation) {
      setErrorMessage("Les mots de passe ne correspondent pas.");
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage("La connexion à Supabase n’est pas configurée.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Ton mot de passe a été modifié.");
      setPassword("");
      setConfirmation("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Impossible de modifier le mot de passe.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell title="Nouveau mot de passe" showBell={false} showNav={false}>
      <div className="space-y-5 pt-8">
        <h1 className="font-display text-[24px] text-text-main">Réinitialiser le mot de passe</h1>
        {!sessionReady ? (
          <p role="status" className="text-sm text-bg-light/70">Vérification du lien…</p>
        ) : !hasSession ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm text-action-error">
              {errorMessage || "Le lien de réinitialisation est invalide ou a expiré."}
            </p>
            <Link href="/connexion" className="text-sm text-text-main">Retour à la connexion</Link>
          </div>
        ) : (
          <form onSubmit={updatePassword} className="space-y-4">
            <label className="block space-y-2 text-sm text-bg-light">
              <span>Nouveau mot de passe</span>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
                className="h-11 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none"
              />
            </label>
            <label className="block space-y-2 text-sm text-bg-light">
              <span>Confirmer le mot de passe</span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                minLength={8}
                required
                className="h-11 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none"
              />
            </label>
            {errorMessage && <p role="alert" className="text-sm text-action-error">{errorMessage}</p>}
            {message && <p role="status" className="text-sm text-text-main">{message}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-full bg-action-main text-bg-light disabled:opacity-60"
            >
              {submitting ? "Enregistrement…" : "Enregistrer le mot de passe"}
            </button>
          </form>
        )}
      </div>
    </MobileShell>
  );
}
