import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { FriendProfileView } from "@/components/features/profile/FriendProfileView";

async function FriendContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FriendProfileView friendId={id} />;
}

export default function FriendProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <MobileShell showTopBar={false} noPadding>
      <Suspense fallback={<div className="p-5 text-xs text-bg-light/60">Chargement...</div>}>
        <FriendContent params={params} />
      </Suspense>
    </MobileShell>
  );
}