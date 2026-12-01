"use client";

import { useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import {
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { TERMS_VERSION } from "@/lib/terms";

export default function InscriptionPage() {
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <MobileShell showTopBar={false} showNav={false} noPadding>
      <div className="px-5 pb-10 pt-7">
        <h1 className="font-display text-[36px] leading-none startrack-gradient-text">
          Inscription
        </h1>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMessage("");
            setErrorMessage("");
            const form = e.currentTarget;
            const formData = new FormData(form);
            const username = formData.get("username")?.toString().trim() ?? "";
            const email = formData.get("email")?.toString().trim() ?? "";
            const password = formData.get("password")?.toString() ?? "";
            const confirmation = formData.get("confirm-password")?.toString() ?? "";
            if (username.length < 2 || username.length > 30) {
              setErrorMessage("Le nom d’utilisateur doit contenir entre 2 et 30 caractères.");
              return;
            }
            if (!acceptedTerms) {
              setErrorMessage("Confirme avoir au moins 16 ans et accepte les conditions d’utilisation.");
              return;
            }
            if (password !== confirmation) {
              setErrorMessage("Les mots de passe ne correspondent pas.");
              return;
            }
            if (password.length < 8) {
              setErrorMessage("Le mot de passe doit contenir au moins 8 caractères.");
              return;
            }
            const supabase = getSupabaseClient();
            if (!supabase) {
              setErrorMessage("La connexion à Supabase n’est pas configurée.");
              return;
            }
            setSubmitting(true);
            try {
              const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                  data: {
                    username,
                    terms_accepted_at: new Date().toISOString(),
                    terms_version: TERMS_VERSION,
                  },
                  emailRedirectTo: `${window.location.origin}/auth/callback`,
                },
              });
              if (error) throw error;
              if (!data.session) {
                setMessage(
                  "Un lien de confirmation vient d’être envoyé. Vérifie ta boîte mail pour activer ton compte.",
                );
              }
            } catch (error) {
              setErrorMessage(
                error instanceof Error ? error.message : "Impossible de créer le compte.",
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
          {message && (
            <p role="status" className="rounded-2xl bg-text-main/10 p-3 text-xs text-text-main">
              {message}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="rounded-2xl bg-action-error/10 p-3 text-xs text-action-error">
              {errorMessage}
            </p>
          )}
          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Nom d’utilisateur</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              minLength={2}
              maxLength={30}
              required
              placeholder="Nom d’utilisateur"
              className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90"
            />
          </label>
          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Adresse mail</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Adresse mail"
              required
              className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90"
            />
          </label>

          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Mot de passe</span>
            <PasswordField visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} />
          </label>

          <label className="flex flex-col gap-3 text-sm text-bg-light">
            <span>Confirmer le mot de passe</span>
            <PasswordField visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} name="confirm-password" />
          </label>

          <label className="flex items-center gap-2 py-1 text-[13px] text-text-main">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              required
              className="h-5 w-5 appearance-none rounded-full border-2 border-text-main bg-bg-light checked:bg-text-main"
            />
            <span>
              J’ai au moins 16 ans et j’accepte les{" "}
              <Link
                href="/conditions-utilisation"
                className="text-text-main underline underline-offset-2"
              >
                conditions d’utilisation
              </Link>
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="h-14 w-full rounded-full bg-action-main text-xl text-bg-light disabled:opacity-60"
          >
            {submitting ? "Création..." : "Inscription"}
          </button>
          <Link
            href="/connexion"
            className="flex h-[60px] w-full items-center justify-center rounded-full border-2 border-action-main text-xl text-bg-light"
          >
            Connexion
          </Link>
        </form>
      </div>
    </MobileShell>
  );
}

function PasswordField({
  visible,
  onToggle,
  name = "password",
}: {
  visible: boolean;
  onToggle: () => void;
  name?: string;
}) {
  return (
    <span className="relative block">
      <input
        type={visible ? "text" : "password"}
        name={name}
        autoComplete="new-password"
        placeholder={name === "password" ? "Mot de passe" : "Mots de passe"}
        required
        className="h-10 w-full rounded-full bg-bg-light px-3 pr-12 text-sm text-text-form outline-none placeholder:text-text-form/90"
      />
      <button
        type="button"
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        onClick={onToggle}
        className="absolute inset-y-0 right-3 flex items-center text-text-main"
      >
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
      </button>
    </span>
  );
}