"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { getSupabaseClient } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const completeSignIn = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setErrorMessage("La connexion à Supabase n’est pas configurée.");
        return;
      }

      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
      const type = url.searchParams.get("type") ?? hashParams.get("type");
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const emailChange = type === "email_change";

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      } else if (
        tokenHash &&
        (type === "signup" || type === "email" || type === "email_change")
      ) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type,
        });
        if (error) throw error;
      } else if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) throw error;
      }

      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        throw new Error("Le lien de confirmation est invalide ou a expiré.");
      }
      if (emailChange) {
        if (active) router.replace("/profil/parametres");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", data.session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (active) {
        router.replace(
          !profile || profile.username === "Startracker" ? "/onboarding" : "/",
        );
      }
    };

    void completeSignIn().catch((error: unknown) => {
      if (active) {
        setErrorMessage(
          error instanceof Error ? error.message : "Impossible de confirmer le compte.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <MobileShell showTopBar={false} showNav={false}>
      <div className="space-y-4 pt-12 text-center">
        <h1 className="font-display text-2xl text-text-main">Confirmation du compte</h1>
        {errorMessage ? (
          <>
            <p role="alert" className="text-sm text-action-error">{errorMessage}</p>
            <Link href="/connexion" className="inline-block rounded-full bg-action-main px-5 py-3 text-sm text-bg-light">
              Retour à la connexion
            </Link>
          </>
        ) : (
          <p role="status" className="text-sm text-bg-light/70">
            Vérification du lien…
          </p>
        )}
      </div>
    </MobileShell>
  );
}
