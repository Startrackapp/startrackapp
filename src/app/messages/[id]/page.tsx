import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { ChatThreadView } from "@/components/features/messages/ChatThreadView";

async function ThreadWrapper({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChatThreadView friendId={id} />;
}

export default function MessageThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <MobileShell showTopBar={false} noPadding>
      <Suspense fallback={<div className="p-5 text-xs text-bg-light/60">Chargement...</div>}>
        <ThreadWrapper params={params} />
      </Suspense>
    </MobileShell>
  );
}