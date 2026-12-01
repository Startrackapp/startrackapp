import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { AlbumDetailView } from "@/components/features/album/AlbumDetailView";
import { getDeezerAlbum } from "@/lib/services/deezer";

async function AlbumContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const album = await getDeezerAlbum(id).catch(() => null);

  if (!album) {
    return (
      <div className="p-6 text-center space-y-2">
        <p className="font-display text-2xl text-text-main">Album introuvable</p>
        <p className="text-xs text-bg-light/60">
          Impossible de charger cet album depuis Deezer.
        </p>
      </div>
    );
  }

  return <AlbumDetailView album={album} />;
}

export default function AlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <MobileShell showTopBar={false} noPadding>
      <Suspense fallback={<div className="h-[351px] bg-white/10 animate-pulse" />}>
        <AlbumContent params={params} />
      </Suspense>
    </MobileShell>
  );
}