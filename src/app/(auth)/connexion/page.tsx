"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import {
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

export default function ConnexionPage() {
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestingReset, setRequestingReset] = useState(false);

  return (
    <MobileShell showTopBar={false} showNav={false} noPadding>
      <div className="px-5 pb-10 pt-7">
        <h1 className="font-display text-[36px] leading-none startrack-gradient-text">
          Connexion
        </h1>

        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setErrorMessage("");
            setForgotMessage("");
            const password = new FormData(event.currentTarget).get("password")?.toString() ?? "";
            const supabase = getSupabaseClient();
            if (!supabase) {
              setErrorMessage("La connexion à Supabase n’est pas configurée.");
              return;
            }
            setSubmitting(true);
            try {
              const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
              });
              if (error) throw error;
              router.replace("/");
            } catch (error) {
              setErrorMessage(
                error instanceof Error ? error.message : "Impossible de se connecter.",
              );
            } finally {
              setSubmitting(false);
            }
          }}
          className="mt-[62px] space-y-4"
        >
          {!isSupabaseConfigured() && (
            <p role="alert" className="rounded-2xl bg-action-error/10 p-3 text-xs text-action-error">
              Supabase n’est pas configuré. Ajoute l’URL du projet et la clé publique dans `.env.local`.
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="rounded-2xl bg-action-error/10 p-3 text-xs text-action-error">
              {errorMessage}
            </p>
          )}
          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Adresse mail</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Adresse mail"
              required
              className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90"
            />
          </label>

          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Mot de passe</span>
            <span className="relative block">
              <input
                name="password"
                autoComplete="current-password"
                type={passwordVisible ? "text" : "password"}
                placeholder="Mot de passe"
                required
                className="h-10 w-full rounded-full bg-bg-light px-3 pr-12 text-sm text-text-form outline-none placeholder:text-text-form/90"
              />
              <button
                type="button"
                aria-label={passwordVisible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                onClick={() => setPasswordVisible((visible) => !visible)}
                className="absolute inset-y-0 right-3 flex items-center text-text-main"
              >
                <PasswordEyeIcon visible={passwordVisible} />
              </button>
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                setErrorMessage("");
                setForgotMessage("");
                if (!email.trim()) {
                  setErrorMessage("Saisis ton adresse mail pour recevoir un lien.");
                  return;
                }
                const supabase = getSupabaseClient();
                if (!supabase) {
                  setErrorMessage("La connexion à Supabase n’est pas configurée.");
                  return;
                }
                setRequestingReset(true);
                try {
                  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                    redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
                  });
                  if (error) throw error;
                  setForgotMessage("Si un compte correspond à cette adresse, un lien de réinitialisation va être envoyé.");
                } catch (error) {
                  setErrorMessage(
                    error instanceof Error ? error.message : "Impossible d’envoyer le lien.",
                  );
                } finally {
                  setRequestingReset(false);
                }
              }}
              disabled={requestingReset}
              className="text-sm text-text-main disabled:opacity-60"
            >
              {requestingReset ? "Envoi du lien…" : "Mot de passe oublié ?"}
            </button>
          </div>
          {forgotMessage && (
            <p role="status" className="text-right text-xs text-bg-light/70">
              {forgotMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-14 w-full rounded-full bg-action-main text-xl text-bg-light disabled:opacity-60"
          >
            {submitting ? "Connexion..." : "Connexion"}
          </button>
          <Link
            href="/inscription"
            className="flex h-[60px] w-full items-center justify-center rounded-full border-2 border-action-main text-xl text-bg-light"
          >
            Inscription
          </Link>

        </form>
      </div>
    </MobileShell>
  );
}

function PasswordEyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 10s2.8-5 8-5 8 5 8 5-2.8 5-8 5-8-5-8-5Z" />
      <circle cx="10" cy="10" r="2.2" />
      {!visible && <path d="m3 17 14-14" />}
    </svg>
  );
}

