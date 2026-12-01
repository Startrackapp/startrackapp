"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { AppLoadingScreen } from "@/components/layout/AppLoadingScreen";
import { useStartrack } from "@/lib/store";
import { getSupabaseClient } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { accountLoaded, storeError, userId } = useStartrack();
  const [errorMessage, setErrorMessage] = useState("");
  const [redirectTarget, setRedirectTarget] = useState<{
    href: "/" | "/profil/parametres";
    userId: string;
  } | null>(null);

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
        if (active) {
          setRedirectTarget({
            href: "/profil/parametres",
            userId: data.session.user.id,
          });
        }
        return;
      }

      if (active) {
        setRedirectTarget({ href: "/", userId: data.session.user.id });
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

  useEffect(() => {
    if (
      redirectTarget &&
      accountLoaded &&
      userId === redirectTarget.userId
    ) {
      router.replace(redirectTarget.href);
    }
  }, [accountLoaded, redirectTarget, router, userId]);

  if (!errorMessage) {
    return (
      <AppLoadingScreen message="Configuration du compte...">
        {storeError && (
          <>
            <p role="alert" className="text-sm text-action-error">{storeError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-action-main px-5 py-3 text-sm text-bg-light"
            >
              Réessayer
            </button>
          </>
        )}
      </AppLoadingScreen>
    );
  }

  return (
    <MobileShell showTopBar={false} showNav={false}>
      <div className="space-y-4 pt-12 text-center">
        <h1 className="font-display text-2xl text-text-main">Confirmation du compte</h1>
        <p role="alert" className="text-sm text-action-error">{errorMessage}</p>
        <Link href="/connexion" className="inline-block rounded-full bg-action-main px-5 py-3 text-sm text-bg-light">
          Retour à la connexion
        </Link>
      </div>
    </MobileShell>
  );
}
