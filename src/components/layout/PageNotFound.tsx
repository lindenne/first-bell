import {
  ButtonLink,
  PageContainer,
  PageHeader,
} from "@/components/foundations";
import { getServerI18n } from "@/lib/i18n/server";

interface PageNotFoundProps {
  homeHref: string;
}

export async function PageNotFound({ homeHref }: PageNotFoundProps) {
  const { dictionary } = await getServerI18n();
  const copy = dictionary.common.notFound;

  return (
    <PageContainer>
      <PageHeader title={copy.title} meta={copy.body} />

      <div className="mt-8">
        <ButtonLink href={homeHref} variant="primary">
          {copy.goHome}
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
