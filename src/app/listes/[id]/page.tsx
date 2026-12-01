import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { ListDetailView } from "@/components/features/profile/ListDetailView";

async function ListContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListDetailView listId={id} />;
}

export default function CustomListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <MobileShell showTopBar={false} noPadding>
      <Suspense fallback={<div className="p-5 text-xs text-bg-light/60">Chargement...</div>}>
        <ListContent params={params} />
      </Suspense>
    </MobileShell>
  );
}