"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { AvatarCropper } from "@/components/features/profile/AvatarCropper";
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
  const [avatarToCrop, setAvatarToCrop] = useState<string | null>(null);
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
    onLoaded: (value: string) => void = setImage,
    maxFileSize = 1_500_000,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    if (!file.type.startsWith("image/")) {
      setImageError("Choisis un fichier image.");
      return;
    }
    if (file.size > maxFileSize) {
      setImageError(
        maxFileSize > 1_500_000
          ? "La photo doit faire moins de 8 Mo."
          : "L’image doit faire moins de 1,5 Mo.",
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onLoaded(reader.result);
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
    const normalizedHandle = handle.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9._-]{2,30}$/.test(normalizedHandle)) {
      setSaveError(
        "Ton identifiant doit contenir entre 2 et 30 lettres, chiffres, points, tirets ou underscores.",
      );
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        username: username.trim(),
        handle: `@${normalizedHandle}`,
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
      <div className="min-h-screen">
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
                onChange={(event) =>
                  readImage(event, setAvatarUrl, setAvatarToCrop, 8_000_000)
                }
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2 text-[13px] leading-4">
              <label className="flex items-center gap-1">
                <span className="shrink-0 font-display text-[#697077]">Nom affiché :</span>
                <input
                  aria-label="Nom d’utilisateur"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="min-w-0 w-full bg-transparent font-display text-bg-light outline-none"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="shrink-0 text-[#697077]">Identifiant public (@) :</span>
                <input
                  aria-label="Identifiant public"
                  value={handle}
                  onChange={(event) => setHandle(event.target.value)}
                  className="min-w-0 w-full bg-transparent text-bg-light outline-none"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="shrink-0 text-[#697077]">Bio :</span>
                <textarea
                  aria-label="Bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  maxLength={480}
                  rows={5}
                  placeholder="add a bio"
                  className="min-h-[112px] min-w-0 w-full resize-y bg-transparent text-[13px] leading-5 text-bg-light outline-none placeholder:text-bg-light"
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
                id="profile-primary-color"
                label="Couleur principale"
                description="Fond de ton profil"
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ProfileColorField
                id="profile-text-color"
                label="Couleur de l’écriture"
                description="Texte affiché sur ton profil"
                value={textColor}
                onChange={setTextColor}
              />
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
    {avatarToCrop && (
      <AvatarCropper
        imageUrl={avatarToCrop}
        onCancel={() => setAvatarToCrop(null)}
        onCrop={(croppedImage) => {
          setAvatarUrl(croppedImage);
          setAvatarToCrop(null);
          setImageError("");
        }}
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
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [hueDraft, setHueDraft] = useState<number | null>(null);
  const hexValue = hexDraft ?? value;
  const hue = hueDraft ?? colorHue(value);

  const updateHexValue = (nextValue: string) => {
    setHexDraft(nextValue);
    const normalized = nextValue.startsWith("#") ? nextValue : `#${nextValue}`;
    if (/^#[\da-f]{6}$/i.test(normalized)) {
      setHueDraft(colorHue(normalized));
      onChange(normalized);
    }
  };

  return (
    <div className="rounded-2xl border border-bg-light/10 bg-bg-dark/50 p-3">
      <div className="flex items-center justify-between gap-3">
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
              const normalized = hexValue.startsWith("#")
                ? hexValue
                : `#${hexValue}`;
              if (/^#[\da-f]{6}$/i.test(normalized)) {
                setHexDraft(normalized);
                setHueDraft(colorHue(normalized));
                onChange(normalized);
              } else {
                setHexDraft(null);
                setHueDraft(null);
              }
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
              onChange={(event) => {
                setHexDraft(null);
                setHueDraft(null);
                onChange(event.target.value);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </div>
      <input
        type="range"
        min="0"
        max="359"
        value={hue}
        aria-label={`Nuance de ${label.toLowerCase()}`}
        onChange={(event) => {
          const nextHue = Number(event.target.value);
          const nextColor = hueColor(nextHue);
          setHueDraft(nextHue);
          setHexDraft(nextColor);
          onChange(nextColor);
        }}
        className="startrack-color-slider mt-3 block w-full"
      />
    </div>
  );
}

function colorHue(hex: string) {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16) / 255;
  const green = parseInt(value.slice(2, 4), 16) / 255;
  const blue = parseInt(value.slice(4, 6), 16) / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const difference = maximum - minimum;
  if (difference === 0) return 0;
  const hue =
    maximum === red
      ? ((green - blue) / difference) % 6
      : maximum === green
        ? (blue - red) / difference + 2
        : (red - green) / difference + 4;
  return Math.round((hue * 60 + 360) % 360);
}

function hueColor(hue: number) {
  const chroma = 0.7;
  const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const [red, green, blue] =
    hue < 60
      ? [chroma, secondary, 0]
      : hue < 120
        ? [secondary, chroma, 0]
        : hue < 180
          ? [0, chroma, secondary]
          : hue < 240
            ? [0, secondary, chroma]
            : hue < 300
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary];
  const offset = 0.15;
  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + offset) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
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
