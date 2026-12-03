"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { PlusMark } from "@/components/ui/PlusMark";
import { useStartrack } from "@/lib/store";
import { getProfileTheme } from "@/lib/profile-theme";
import type { AlbumSummary, ArtistSummary } from "@/types/startrack";

const EMPTY_SLOTS = [0, 1, 2, 3];
type PickerType = "artist" | "album";

export default function ModifierProfilPage() {
  const { ready } = useStartrack();

  if (!ready) {
    return (
      <MobileShell showTopBar={false} noPadding>
        <div className="h-[155px] bg-gradient-to-b from-bg-light via-[#b8b5a9] to-bg-dark" />
      </MobileShell>
    );
  }

  return <ProfileEditor />;
}

function ProfileEditor() {
  const router = useRouter();
  const {
    profile,
    followedArtists,
    trackedAlbums,
    updateProfile,
  } = useStartrack();
  const [username, setUsername] = useState(profile.username);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? "");
  const [bannerUrl, setBannerUrl] = useState(profile.bannerUrl ?? "");
  const [primaryColor, setPrimaryColor] = useState(
    () => getProfileTheme(profile).primaryColor,
  );
  const [textColor, setTextColor] = useState(
    () => getProfileTheme(profile).textColor,
  );
  const [imageError, setImageError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [artists, setArtists] = useState(
    () => profile.topArtists?.slice(0, 4) ?? followedArtists.slice(0, 4),
  );
  const [albums, setAlbums] = useState(
    () =>
      profile.topAlbums?.slice(0, 4) ??
      Object.values(trackedAlbums)
        .map((entry) => entry.album)
        .slice(0, 4),
  );
  const [pickerType, setPickerType] = useState<PickerType | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  const profileTheme = getProfileTheme({ primaryColor, textColor });

  const readImage = (
    event: ChangeEvent<HTMLInputElement>,
    setImage: (value: string) => void,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    if (!file.type.startsWith("image/")) {
      setImageError("Choisis un fichier image.");
      return;
    }
    if (file.size > 1_500_000) {
      setImageError("L’image doit faire moins de 1,5 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
        setImageError("");
      } else {
        setImageError("Impossible de lire cette image.");
      }
    };
    reader.onerror = () => setImageError("Impossible de lire cette image.");
    reader.readAsDataURL(file);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError("");
    setSaving(true);
    try {
      await updateProfile({
        username: username.trim(),
        handle: handle.trim(),
        bio: bio.trim(),
        avatarUrl,
        bannerUrl,
        primaryColor,
        textColor,
        topArtists: artists,
        topAlbums: albums,
      });
      router.push("/profil");
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Impossible d’enregistrer le profil.",
      );
    } finally {
      setSaving(false);
    }
  };

  const addArtist = (artist: ArtistSummary) => {
    if (artists.length >= 4 || artists.some((item) => item.id === artist.id)) return;
    setArtists((current) => [...current, artist]);
    setPickerType(null);
  };

  const addAlbum = (album: AlbumSummary) => {
    if (albums.length >= 4 || albums.some((item) => item.id === album.id)) return;
    setAlbums((current) => [...current, album]);
    setPickerType(null);
  };

  return (
    <>
    <MobileShell showTopBar={false} noPadding>
      <div className="min-h-screen" style={profileTheme.style}>
      <form onSubmit={handleSave} className="pb-5">
        <div className="relative h-[155px] w-full overflow-hidden bg-gradient-to-b from-bg-dark via-[#b8b5a9] to-bg-dark">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute right-[18px] top-[100px] flex gap-2">
            <button
              type="button"
              aria-label={bannerUrl ? "Changer la bannière" : "Choisir une bannière"}
              onClick={() => bannerInput.current?.click()}
              className="glass-circle flex h-10 items-center gap-2 rounded-full px-3 text-xs text-bg-light"
            >
              <img src="/icons/photo.svg" alt="" width="18" height="15" />
              <span>{bannerUrl ? "Changer" : "Choisir une bannière"}</span>
            </button>
            {bannerUrl && (
              <button
                type="button"
                aria-label="Retirer la bannière"
                onClick={() => setBannerUrl("")}
                className="glass-circle flex h-10 w-10 items-center justify-center rounded-full"
              >
                <img src="/icons/croix.svg" alt="" width="12" height="12" />
              </button>
            )}
          </div>
          <input
            ref={bannerInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => readImage(event, setBannerUrl)}
          />
        </div>

        <div className="px-5">
          <div className="relative mt-[5px] flex min-h-[105px] items-center gap-[18px]">
            <div className="relative h-[100px] w-[100px] shrink-0">
              <button
                type="button"
                aria-label="Changer la photo de profil"
                onClick={() => avatarInput.current?.click()}
                className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#dfe2e7] text-[#697077]"
              >
                <FriendAvatar
                  friend={{ name: username, handle, avatarUrl }}
                  className="h-full w-full object-cover"
                />
              </button>
              <span className="glass-circle pointer-events-none absolute -right-1 bottom-0 flex h-10 w-10 items-center justify-center rounded-full">
                <img src="/icons/photo.svg" alt="" width="22" height="18" />
              </span>
              <input
                ref={avatarInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => readImage(event, setAvatarUrl)}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2 text-[13px] leading-4">
              <label className="flex items-center gap-1">
                <span className="shrink-0 font-display text-[#697077]">Nom d’utilisateur :</span>
                <input
                  aria-label="Nom d’utilisateur"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="min-w-0 w-full bg-transparent font-display text-bg-light outline-none"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="shrink-0 text-[#697077]">Identifiant public :</span>
                <input
                  aria-label="Identifiant public"
                  value={handle}
                  onChange={(event) => setHandle(event.target.value)}
                  className="min-w-0 w-full bg-transparent text-bg-light outline-none"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="shrink-0 text-[#697077]">Bio :</span>
                <input
                  aria-label="Bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  placeholder="add a bio"
                  className="min-w-0 w-full bg-transparent text-bg-light outline-none placeholder:text-bg-light"
                />
              </label>
            </div>
          </div>

          {imageError && (
            <p role="alert" className="mt-2 text-xs text-action-error">
              {imageError}
            </p>
          )}
          {saveError && (
            <p role="alert" className="mt-2 text-xs text-action-error">
              {saveError}
            </p>
          )}

          <section className="mt-5">
            <h2 className="font-display text-[22px] leading-7 text-bg-light">
              Personnalisation du profil
            </h2>
            <div className="mt-3 space-y-4 rounded-[22px] border border-bg-light/10 bg-bg-light/5 p-4">
              <ProfileColorField
                key={`primary-${primaryColor}`}
                id="profile-primary-color"
                label="Couleur principale"
                description="Fond de ton profil"
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ProfileColorField
                key={`text-${textColor}`}
                id="profile-text-color"
                label="Couleur de l’écriture"
                description="Texte affiché sur ton profil"
                value={textColor}
                onChange={setTextColor}
              />
              <div className="flex items-center gap-3 rounded-2xl bg-bg-dark/60 p-3">
                <span
                  aria-hidden="true"
                  className="h-9 w-9 shrink-0 rounded-full"
                  style={{ backgroundColor: primaryColor }}
                />
                <div>
                  <p className="text-sm font-medium text-bg-light">Aperçu du profil</p>
                  <p className="text-xs" style={{ color: textColor }}>
                    Texte de ton profil
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-[17px]">
            <h2 className="font-display text-[22px] leading-7 text-bg-light">
              Top artistes
            </h2>
            <div className="mt-3 grid grid-cols-4 gap-[10px]">
              {EMPTY_SLOTS.map((slot) => {
                const artist = artists[slot];
                return (
                  <ArtistSlot
                    key={artist?.id ?? `empty-artist-${slot}`}
                    artist={artist}
                    onAdd={() => setPickerType("artist")}
                    onRemove={
                      artist
                        ? () => setArtists((current) => current.filter((item) => item.id !== artist.id))
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </section>

          <section className="mt-2">
            <h2 className="font-display text-[22px] leading-7 text-bg-light">
              Top albums
            </h2>
            <div className="mt-3 grid grid-cols-4 gap-[10px]">
              {EMPTY_SLOTS.map((slot) => {
                const album = albums[slot];
                return (
                  <AlbumSlot
                    key={album?.id ?? `empty-album-${slot}`}
                    album={album}
                    onAdd={() => setPickerType("album")}
                    onRemove={
                      album
                        ? () => setAlbums((current) => current.filter((item) => item.id !== album.id))
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="mt-[28px] h-[56px] w-full rounded-full bg-action-main text-[20px] text-bg-light disabled:opacity-60"
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
      </div>
    </MobileShell>
    {pickerType && (
      <CatalogPicker
        type={pickerType}
        selectedArtistIds={artists.map((artist) => artist.id)}
        selectedAlbumIds={albums.map((album) => album.id)}
        onClose={() => setPickerType(null)}
        onSelectArtist={addArtist}
        onSelectAlbum={addAlbum}
      />
    )}
    </>
  );
}

function ProfileColorField({
  id,
  label,
  description,
  value,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [hexValue, setHexValue] = useState(value);

  const updateHexValue = (nextValue: string) => {
    setHexValue(nextValue);
    if (/^#[\da-f]{6}$/i.test(nextValue)) onChange(nextValue);
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-bg-light/10 bg-bg-dark/50 p-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-bg-light">
          {label}
        </label>
        <p className="mt-1 text-xs text-bg-light/60">{description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <input
          type="text"
          value={hexValue}
          aria-label={`${label} en hexadécimal`}
          autoCapitalize="characters"
          maxLength={7}
          onChange={(event) => updateHexValue(event.target.value)}
          onBlur={() => {
            if (!/^#[\da-f]{6}$/i.test(hexValue)) setHexValue(value);
          }}
          className="h-9 w-[76px] rounded-lg border border-bg-light/20 bg-bg-dark px-2 font-mono text-[11px] uppercase text-bg-light outline-none focus:ring-2 focus:ring-action-main"
        />
        <label
          htmlFor={id}
          className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-bg-light/40 p-1 focus-within:ring-2 focus-within:ring-action-main"
        >
          <span
            aria-hidden="true"
            className="h-full w-full rounded-full border border-bg-light/20"
            style={{ backgroundColor: value }}
          />
          <input
            id={id}
            type="color"
            value={value}
            aria-label={label}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </div>
  );
}

function ArtistSlot({
  artist,
  onAdd,
  onRemove,
}: {
  artist?: ArtistSummary;
  onAdd: () => void;
  onRemove?: () => void;
}) {
  if (!artist) {
    return (
      <button
        type="button"
        aria-label="Ajouter un artiste"
        onClick={onAdd}
        className="glass-surface flex aspect-square w-full items-center justify-center rounded-full"
      >
        <PlusMark />
      </button>
    );
  }

  return (
    <div className="min-w-0 text-center">
      <div className="relative aspect-square">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#dfe2e7]">
          <img
            src={artist.pictureUrl}
            alt={artist.name}
            className="h-full w-full object-cover"
          />
        </div>
        <RemoveButton
          label={`Retirer ${artist.name}`}
          onClick={() => onRemove?.()}
        />
      </div>
      <p className="mt-1 truncate text-[12px] leading-4 text-bg-light">{artist.name}</p>
    </div>
  );
}

function AlbumSlot({
  album,
  onAdd,
  onRemove,
}: {
  album?: AlbumSummary;
  onAdd: () => void;
  onRemove?: () => void;
}) {
  if (!album) {
    return (
      <button
        type="button"
        aria-label="Ajouter un album"
        onClick={onAdd}
        className="glass-surface flex aspect-square w-full items-center justify-center rounded-[24px]"
      >
        <PlusMark />
      </button>
    );
  }

  return (
    <div className="min-w-0">
      <div className="relative aspect-square">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[24px] bg-[#dfe2e7]">
          <img
            src={album.coverUrl}
            alt={album.title}
            className="h-full w-full object-cover"
          />
        </div>
        <RemoveButton
          label={`Retirer ${album.title}`}
          onClick={() => onRemove?.()}
        />
      </div>
      <p className="mt-1 truncate text-[12px] leading-4 text-bg-light">{album.title}</p>
      <p className="truncate text-[10px] leading-3 text-action-main">{album.artistName}</p>
    </div>
  );
}

function RemoveButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  const buttonClass =
    "glass-circle absolute -right-0.5 -top-0.5 flex h-[30px] w-[30px] items-center justify-center rounded-full";
  return (
    <button type="button" aria-label={label} onClick={onClick} className={buttonClass}>
      <img src="/icons/croix.svg" alt="" width="12" height="12" />
    </button>
  );
}

function CatalogPicker({
  type,
  selectedArtistIds,
  selectedAlbumIds,
  onClose,
  onSelectArtist,
  onSelectAlbum,
}: {
  type: PickerType;
  selectedArtistIds: string[];
  selectedAlbumIds: string[];
  onClose: () => void;
  onSelectArtist: (artist: ArtistSummary) => void;
  onSelectAlbum: (album: AlbumSummary) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    artists: ArtistSummary[];
    albums: AlbumSummary[];
  }>({ artists: [], albums: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/deezer/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("La recherche est indisponible pour le moment.");
        }
        const data = (await response.json()) as {
          artists?: ArtistSummary[];
          albums?: AlbumSummary[];
          error?: string;
        };
        if (data.error) throw new Error(data.error);
        setResults({
          artists: data.artists ?? [],
          albums: data.albums ?? [],
        });
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Une erreur est survenue pendant la recherche.",
        );
        setResults({ artists: [], albums: [] });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const artists = results.artists.filter(
    (artist) => !selectedArtistIds.includes(artist.id),
  );
  const albums = results.albums.filter(
    (album) => !selectedAlbumIds.includes(album.id),
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="catalog-picker-title"
        className="w-full max-w-[353px] rounded-[30px] border border-white/15 bg-[#222222] p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="catalog-picker-title"
            className="font-display text-[22px] text-text-main"
          >
            Ajouter {type === "artist" ? "un artiste" : "un album"}
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
          </button>
        </div>
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            setLoading(Boolean(value.trim()));
            setError("");
          }}
          placeholder={type === "artist" ? "Rechercher un artiste..." : "Rechercher un album..."}
          className="h-11 w-full rounded-full border border-white/20 bg-white/10 px-4 text-sm text-bg-light outline-none placeholder:text-bg-light/50 focus:border-text-main"
        />
        <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
          {loading && (
            <p className="py-3 text-center text-sm text-bg-light/70">
              Recherche en cours...
            </p>
          )}
          {error && (
            <p role="alert" className="py-3 text-center text-sm text-action-error">
              {error}
            </p>
          )}
          {!query.trim() && !loading && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Saisis un nom pour rechercher dans le catalogue.
            </p>
          )}
          {query.trim() && !loading && !error && (type === "artist" ? artists : albums).length === 0 && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Aucun résultat.
            </p>
          )}
          {query.trim() && !loading && !error && type === "artist"
            ? artists.map((artist) => (
                <button
                  type="button"
                  key={artist.id}
                  onClick={() => onSelectArtist(artist)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-white/10"
                >
                  <img
                    src={artist.pictureUrl}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-bg-light">
                    {artist.name}
                  </span>
                  <img src="/icons/plus.svg" alt="" width="18" height="18" />
                </button>
              ))
            : query.trim() && !loading && !error
              ? albums.map((album) => (
                <button
                  type="button"
                  key={album.id}
                  onClick={() => onSelectAlbum(album)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-white/10"
                >
                  <img
                    src={album.coverUrl}
                    alt=""
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-bg-light">
                      {album.title}
                    </span>
                    <span className="block truncate text-xs text-bg-light/60">
                      {album.artistName}
                    </span>
                  </span>
                  <img src="/icons/plus.svg" alt="" width="18" height="18" />
                </button>
              ))
              : null}
        </div>
      </section>
    </div>
  );
}
