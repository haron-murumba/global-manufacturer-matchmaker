import { notFound } from "next/navigation";
import { apiRequest } from "@/lib/api";
import CMSPublicPage from "@/components/CMSPublicPage";

async function getPublishedPage(slug) {
  try {
    const response = await apiRequest(
      `/api/cms/pages/${encodeURIComponent(slug)}`
    );

    if (!response?.success || !response?.content) return null;
    return response;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);

  if (!page) {
    return { title: "Page not found | GMM" };
  }

  const content = page.content;

  return {
    title: content.seoTitle || content.title || "GMM",
    description:
      content.seoDescription ||
      content.summary ||
      "Global Manufacturer Matchmaker connects products with manufacturers.",
  };
}

export default async function PublicCMSPage({ params }) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);

  if (!page) notFound();

  return <CMSPublicPage content={page.content} slug={page.slug} />;
}
