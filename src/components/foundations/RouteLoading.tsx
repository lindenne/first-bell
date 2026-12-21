import { PageContainer } from "./Surface";

export function RouteLoading() {
  return (
    <PageContainer className="space-y-4">
      <div className="space-y-2">
        <div className="h-3 w-24 rounded bg-subtle" />
        <div className="h-7 w-48 rounded bg-subtle" />
      </div>

      <div className="space-y-3 border-y border-border-default py-5">
        <div className="h-4 w-32 rounded bg-subtle" />
        <div className="h-14 w-full rounded-lg bg-elevated" />
        <div className="h-14 w-full rounded-lg bg-elevated" />
      </div>
    </PageContainer>
  );
}
