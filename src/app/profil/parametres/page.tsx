"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { useStartrack } from "@/lib/store";
import { getSupabaseClient } from "@/lib/supabase";

export default function ParametresPage() {
  const router = useRouter();
  const {
    email,
    userId,
    ready,
    accountLoaded,
    profile,
    theme,
    trackedAlbums,
    listenlist,
    followedArtists,
    reviews,
    collection,
    lists,
    friends,
    friendRequests,
    sentFriendRequests,
    conversations,
    hydratedFromCatalog,
    onboardingCompleted,
    setTheme,
    signOut,
    deleteAccount,
  } = useStartrack();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [accountForm, setAccountForm] = useState<"email" | "password" | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [signOutError, setSignOutError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const showAccountForm = (form: "email" | "password") => {
    setAccountForm((current) => current === form ? null : form);
    setAccountMessage("");
    setAccountError("");
  };

  const updateEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountMessage("");
    setAccountError("");
    if (!newEmail.trim()) {
      setAccountError("Saisis une adresse e-mail valide.");
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAccountError("La connexion à Supabase n’est pas configurée.");
      return;
    }

    setSavingAccount(true);
    try {
      const { error } = await supabase.auth.updateUser(
        { email: newEmail.trim() },
        { emailRedirectTo: `${window.location.origin}/auth/callback` },
      );
      if (error) throw error;
      setAccountMessage(
        "Un lien de confirmation a été envoyé. La nouvelle adresse sera activée après vérification.",
      );
      setNewEmail("");
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Impossible de modifier l’adresse e-mail.",
      );
    } finally {
      setSavingAccount(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountMessage("");
    setAccountError("");
    if (newPassword.length < 8) {
      setAccountError("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAccountError("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAccountError("La connexion à Supabase n’est pas configurée.");
      return;
    }

    setSavingAccount(true);
    try {
      if (currentPassword && email) {
        const { error: reauthError } = await supabase.auth.signInWithPassword({
          email,
          password: currentPassword,
        });
        if (reauthError) throw reauthError;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setAccountMessage("Ton mot de passe a été modifié.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setAccountError(
        error instanceof Error ? error.message : "Impossible de modifier le mot de passe.",
      );
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/connexion");
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Impossible de se déconnecter.",
      );
    } finally {
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError("");
    try {
      await deleteAccount();
      router.replace("/inscription");
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Impossible de supprimer le compte.",
      );
      return;
    }
  };

  const exportAccountData = () => {
    setExportError("");
    setExportStatus("");
    if (!userId || !accountLoaded) {
      setExportError("Les données du compte ne sont pas encore chargées. Réessaie dans un instant.");
      return;
    }

    try {
      const exportData = {
        exportedAt: new Date().toISOString(),
        account: { id: userId, email },
        profile,
        preferences: { theme },
        library: {
          trackedAlbums,
          listenlist,
          followedArtists,
          collection,
          lists,
          hydratedFromCatalog,
          onboardingCompleted,
        },
        reviews: reviews.filter((review) => review.authorId === userId),
        friendships: {
          friends: friends.map(({ id, handle }) => ({ id, handle })),
          receivedRequests: friendRequests.map(({ id, sender }) => ({
            id,
            senderId: sender.id,
            senderHandle: sender.handle,
          })),
          sentRequests: sentFriendRequests.map(({ id, handle }) => ({
            id,
            handle,
          })),
        },
        conversations,
      };
      const file = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `startrack-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setExportStatus("L’export de tes données a été téléchargé sur cet appareil.");
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Impossible de préparer l’export des données.",
      );
    }
  };

  return (
    <MobileShell title="Paramètres">
      <div className="space-y-7 pb-4">
        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-[18px] text-text-main">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-action-main" />
            Mon compte
          </h2>
          <div className="glass-surface rounded-[28px] p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-text-main/25 bg-text-main/10 text-text-main">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 21a7 7 0 0 1 14 0" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-bg-light">Adresse e-mail</p>
                <p className="mt-1 truncate text-xs text-bg-light/65">
                  {email || "Aucune adresse e-mail"}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => showAccountForm("email")}
                className="rounded-full border border-text-main/30 bg-text-main/10 px-3 py-2.5 text-xs font-medium text-text-main transition-colors hover:bg-text-main/20"
              >
                Modifier l’e-mail
              </button>
              <button
                type="button"
                onClick={() => showAccountForm("password")}
                className="rounded-full border border-action-main/30 bg-action-main/10 px-3 py-2.5 text-xs font-medium text-action-main transition-colors hover:bg-action-main/20"
              >
                Modifier le mot de passe
              </button>
            </div>
            {accountForm === "email" && (
              <form onSubmit={updateEmail} className="mt-4 space-y-3 border-t border-bg-light/10 pt-4">
                <label className="block space-y-2 text-xs text-bg-light/75">
                  <span>Nouvelle adresse e-mail</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                    required
                    className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="h-10 w-full rounded-full bg-action-main text-sm text-bg-light disabled:opacity-60"
                >
                  {savingAccount ? "Envoi…" : "Envoyer le lien de confirmation"}
                </button>
              </form>
            )}
            {accountForm === "password" && (
              <form onSubmit={updatePassword} className="mt-4 space-y-3 border-t border-bg-light/10 pt-4">
                <label className="block space-y-2 text-xs text-bg-light/75">
                  <span>Mot de passe actuel (facultatif)</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none"
                  />
                </label>
                <label className="block space-y-2 text-xs text-bg-light/75">
                  <span>Nouveau mot de passe</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    minLength={8}
                    required
                    className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none"
                  />
                </label>
                <label className="block space-y-2 text-xs text-bg-light/75">
                  <span>Confirmer le nouveau mot de passe</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    required
                    className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="h-10 w-full rounded-full bg-action-main text-sm text-bg-light disabled:opacity-60"
                >
                  {savingAccount ? "Enregistrement…" : "Enregistrer le mot de passe"}
                </button>
              </form>
            )}
            {(accountMessage || accountError) && (
              <p
                role={accountError ? "alert" : "status"}
                className={`mt-3 text-xs leading-5 ${
                  accountError ? "text-action-error" : "text-text-main"
                }`}
              >
                {accountError || accountMessage}
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-[18px] text-text-main">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-action-main" />
            Apparence
          </h2>
          <div className="space-y-2">
            <button
              type="button"
              role="switch"
              aria-checked={theme === "light"}
              aria-label={theme === "light" ? "Désactiver le mode clair" : "Activer le mode clair"}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="glass-surface flex w-full items-center gap-3 rounded-[28px] p-4 text-left transition-transform active:scale-[0.99]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-action-main/30 bg-action-main/10 text-action-main">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {theme === "light" ? (
                    <>
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                    </>
                  ) : (
                    <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
                  )}
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[16px] text-bg-light">
                  Mode {theme === "light" ? "clair" : "sombre"}
                </span>
                <span className="mt-1 block text-xs leading-5 text-bg-light/60">
                  Inverse les fonds beige et gris dans l’application.
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${
                  theme === "light" ? "bg-gradient-to-r from-action-main to-text-main" : "bg-bg-light/20"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-bg-light transition-transform ${
                    theme === "light" ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              disabled={theme === "dark"}
              className="min-h-10 px-2 text-xs text-text-main underline underline-offset-4 disabled:opacity-50"
            >
              Rétablir le thème par défaut
            </button>
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-[18px] text-text-main">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-action-main" />
            Mes données
          </h2>
          <div className="glass-surface rounded-[28px] p-4">
            <p className="text-sm leading-6 text-bg-light/75">
              Télécharge une copie JSON de ton profil, de ta bibliothèque, de tes avis,
              de tes relations et de tes conversations.
            </p>
            <button
              type="button"
              onClick={exportAccountData}
              disabled={!ready || !accountLoaded}
              className="mt-4 min-h-11 w-full rounded-full border border-action-main/40 bg-action-main/10 px-4 text-sm text-action-main transition-colors hover:bg-action-main/20 disabled:opacity-50"
            >
              Télécharger mes données
            </button>
            {(exportError || exportStatus) && (
              <p
                role={exportError ? "alert" : "status"}
                className={`mt-3 text-xs leading-5 ${
                  exportError ? "text-action-error" : "text-text-main"
                }`}
              >
                {exportError || exportStatus}
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-[18px] text-text-main">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-action-main" />
            Appareil et notifications
          </h2>
          <div className="glass-surface space-y-3 rounded-[28px] p-4 text-sm leading-6 text-bg-light/75">
            <p>
              La version web ne demande pas l’accès à ta caméra, ton micro, ta
              localisation ou tes capteurs. Pour une photo de profil ou une bannière,
              tu choisis toi-même un fichier dans le sélecteur de ton appareil.
            </p>
            <p>
              La cloche affiche les demandes d’amis dans l’application ; Startrack
              n’envoie pas de notifications push, sonores ou vibrantes.
            </p>
            <p>
              La langue disponible est le français (France). Le Wi-Fi, les données
              mobiles, le VPN, le plein écran et le Picture-in-Picture se règlent
              dans ton navigateur ou ton système, pas dans Startrack.
            </p>
            <p>
              Le mode développeur et la simulation de localisation ne sont pas
              proposés dans cette application web.
            </p>
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-[18px] text-text-main">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-action-main" />
            Sécurité
          </h2>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setSignOutError("");
                setConfirmSignOut(true);
              }}
              className="glass-surface flex w-full items-center gap-3 rounded-[28px] p-4 text-left transition-transform active:scale-[0.99]"
              disabled={signingOut}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-text-main/25 bg-text-main/10 text-text-main">
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 17l5-5-5-5m5 5H3" />
                  <path d="M12 3h7v18h-7" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[16px] text-bg-light">
                  {signingOut ? "Déconnexion…" : "Déconnexion"}
                </span>
                <span className="mt-1 block text-xs leading-5 text-bg-light/60">
                  Fermer ta session sur cet appareil.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl leading-none text-text-main">›</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError("");
                setConfirmDelete(true);
              }}
              className="flex w-full items-center gap-3 rounded-[28px] border border-action-error/30 bg-action-error/10 p-4 text-left transition-colors hover:bg-action-error/15"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-action-error/25 bg-action-error/15 text-action-error">
                <svg
                  aria-hidden="true"
                  width="18"
                  height="20"
                  viewBox="0 0 18 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 5 15.1 17.1a2 2 0 0 1-2 1.9H4.9a2 2 0 0 1-2-1.9L2 5m5 4v6m4-6v6m1-10V2H6v3M1 5h16" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[16px] text-action-error">
                  Supprimer le compte
                </span>
                <span className="mt-1 block text-xs leading-5 text-action-error/75">
                  Effacer le profil et les données associées à ton compte Startrack.
                </span>
              </span>
              <span aria-hidden="true" className="text-xl leading-none text-action-error">›</span>
            </button>
          </div>
        </section>
        <Link
          href="/conditions-utilisation"
          className="inline-flex min-h-10 items-center text-sm text-text-main underline underline-offset-4"
        >
          Conditions d’utilisation
        </Link>
        <Link
          href="/confidentialite"
          className="ml-4 inline-flex min-h-10 items-center text-sm text-text-main underline underline-offset-4"
        >
          Confidentialité
        </Link>
      </div>

      {confirmSignOut && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !signingOut) {
              setConfirmSignOut(false);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="sign-out-title"
            aria-describedby="sign-out-description"
            className="glass-surface w-full max-w-[353px] rounded-[30px] p-5"
          >
            <h2 id="sign-out-title" className="font-display text-xl text-text-main">
              Es-tu sûr de vouloir te déconnecter ?
            </h2>
            <p id="sign-out-description" className="mt-3 text-sm leading-6 text-bg-light/70">
              Tu devras te reconnecter pour accéder à ton compte.
            </p>
            {signOutError && (
              <p role="alert" className="mt-3 text-sm text-action-error">
                {signOutError}
              </p>
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmSignOut(false)}
                disabled={signingOut}
                className="flex-1 rounded-full border border-bg-light/20 px-4 py-3 text-sm text-bg-light transition-colors hover:bg-bg-light/10 disabled:opacity-60"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="flex-1 rounded-full bg-action-main px-4 py-3 text-sm font-medium text-bg-light disabled:opacity-60"
              >
                {signingOut ? "Déconnexion…" : "Me déconnecter"}
              </button>
            </div>
          </section>
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmDelete(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-description"
            className="glass-surface w-full max-w-[353px] rounded-[30px] p-5"
          >
            <h2 id="delete-account-title" className="font-display text-xl text-action-error">
              Es-tu sûr de vouloir supprimer ton compte ?
            </h2>
            <p
              id="delete-account-description"
              className="mt-3 text-sm leading-6 text-bg-light/70"
            >
              Cette action effacera le profil et les données Startrack stockées dans ce
              compte, y compris les avis, les amis et les messages. Elle est irréversible.
            </p>
            {deleteError && (
              <p role="alert" className="mt-3 text-sm text-action-error">
                {deleteError}
              </p>
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-full border border-bg-light/20 px-4 py-3 text-sm text-bg-light transition-colors hover:bg-bg-light/10"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="flex-1 rounded-full bg-action-error px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-action-error/85"
              >
                Supprimer définitivement
              </button>
            </div>
          </section>
        </div>
      )}
    </MobileShell>
  );
}
