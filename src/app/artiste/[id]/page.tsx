import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { ArtistDetailView } from "@/components/features/artist/ArtistDetailView";
import { getDeezerArtist } from "@/lib/services/deezer";

async function ArtistContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artist = await getDeezerArtist(id).catch(() => null);

  if (!artist) {
    return (
      <div className="p-6 text-center space-y-2">
        <p className="font-display text-2xl text-text-main">Artiste introuvable</p>
      </div>
    );
  }

  return <ArtistDetailView artist={artist} />;
}

export default function ArtistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <MobileShell showTopBar={false} noPadding>
      <Suspense fallback={<div className="h-[245px] bg-white/10 animate-pulse" />}>
        <ArtistContent params={params} />
      </Suspense>
    </MobileShell>
  );
}