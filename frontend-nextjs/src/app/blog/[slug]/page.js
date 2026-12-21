import Link from "next/link";
import { notFound } from "next/navigation";
import { apiRequest } from "@/lib/api";

async function getArticle(slug) {
  try {
    const response = await apiRequest(`/api/blog/posts/${encodeURIComponent(slug)}`);
    return response?.success && response?.content ? response : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  const content = article?.content;

  return {
    title: content?.seoTitle || (content?.title ? `${content.title} | GMM Insights` : "Article not found | GMM"),
    description: content?.seoDescription || content?.summary || "Insights from Global Manufacturer Matchmaker.",
  };
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article?.content) notFound();

  const content = article.content;

  return (
    <main style={{ minHeight: "100vh", background: "#f5f7fa", color: "#172033" }}>
      <header style={{ background: "#101b2d", color: "white", padding: "20px 6%", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <Link href="/" style={{ color: "white", fontWeight: 800, textDecoration: "none" }}>
          GLOBAL MANUFACTURER MATCHMAKER
        </Link>
        <Link href="/blog" style={{ color: "white" }}>All insights</Link>
      </header>

      <article style={{ maxWidth: 850, margin: "auto", padding: "55px 24px 90px" }}>
        <Link href="/blog" style={{ color: "#1768a8", fontWeight: 700 }}>← Back to insights</Link>
        <p style={{ color: "#1768a8", fontWeight: 700, marginTop: 35 }}>{content.category || "GMM Insights"}</p>
        <h1 style={{ fontSize: "clamp(34px, 6vw, 54px)", lineHeight: 1.15 }}>{content.title}</h1>
        {content.featuredImageUrl && (
          <img src={content.featuredImageUrl} alt={content.featuredImageAlt || content.title} style={{ width: "100%", maxHeight: 460, objectFit: "cover", borderRadius: 14, margin: "20px 0" }} />
        )}
        {content.summary && <p style={{ fontSize: 19, lineHeight: 1.7, color: "#435168" }}>{content.summary}</p>}
        <div style={{ fontSize: 17, lineHeight: 1.85, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {content.body || ""}
        </div>
        {content.tags?.length > 0 && (
          <p style={{ color: "#687589", marginTop: 30 }}>Topics: {content.tags.join(" · ")}</p>
        )}
      </article>

      <footer style={{ background: "#101b2d", color: "#c7d0dd", padding: 24, textAlign: "center" }}>
        © {new Date().getFullYear()} Global Manufacturer Matchmaker. All rights reserved.
      </footer>
    </main>
  );
}
