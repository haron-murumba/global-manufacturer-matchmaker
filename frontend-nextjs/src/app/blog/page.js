import Link from "next/link";
import { apiRequest } from "@/lib/api";

export const metadata = {
  title: "Blog & Insights | Global Manufacturer Matchmaker",
  description: "Updates and insights on manufacturing and global sourcing.",
};

async function getPosts() {
  try {
    const response = await apiRequest("/api/blog/posts");
    return response?.posts || [];
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <main style={{ minHeight: "100vh", background: "#f5f7fa", color: "#172033" }}>
      <header style={{ background: "#101b2d", color: "white", padding: "20px 6%", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <Link href="/" style={{ color: "white", fontWeight: 800, textDecoration: "none" }}>
          GLOBAL MANUFACTURER MATCHMAKER
        </Link>
        <nav style={{ display: "flex", gap: 20 }}>
          <Link href="/" style={{ color: "white" }}>Home</Link>
          <Link href="/blog" style={{ color: "white" }}>Blog</Link>
          <Link href="/contact-us" style={{ color: "white" }}>Contact</Link>
          <Link href="/login" style={{ color: "white" }}>Sign in</Link>
        </nav>
      </header>

      <section style={{ maxWidth: 1120, margin: "auto", padding: "64px 24px 30px" }}>
        <p style={{ color: "#1768a8", fontWeight: 700, letterSpacing: 2 }}>GMM INSIGHTS</p>
        <h1 style={{ fontSize: "clamp(36px, 6vw, 56px)", margin: "12px 0" }}>Blog &amp; Insights</h1>
        <p style={{ color: "#586477", fontSize: 18, lineHeight: 1.6 }}>
          Updates and practical perspectives on product development, manufacturing and global sourcing.
        </p>
      </section>

      <section style={{ maxWidth: 1120, margin: "auto", padding: "10px 24px 80px" }}>
        {posts.length === 0 ? (
          <div style={{ background: "white", padding: 30, borderRadius: 14 }}>
            <h2>No articles published yet</h2>
            <p>New insights will appear here when published by the GMM team.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 22 }}>
            {posts.map((post) => (
              <article key={post.slug} style={{ background: "white", border: "1px solid #e1e7ef", borderRadius: 14, overflow: "hidden" }}>
                {post.featuredImageUrl && (
                  <img src={post.featuredImageUrl} alt={post.featuredImageAlt || post.title} style={{ width: "100%", height: 210, objectFit: "cover" }} />
                )}
                <div style={{ padding: 24 }}>
                  <p style={{ color: "#1768a8", fontWeight: 700 }}>{post.category || "GMM Insights"}</p>
                  <h2>{post.title}</h2>
                  {post.summary && <p style={{ color: "#586477", lineHeight: 1.6 }}>{post.summary}</p>}
                  <Link href={`/blog/${encodeURIComponent(post.slug)}`} style={{ color: "#1267a5", fontWeight: 700 }}>
                    Read article →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer style={{ background: "#101b2d", color: "#c7d0dd", padding: 24, textAlign: "center" }}>
        © {new Date().getFullYear()} Global Manufacturer Matchmaker. All rights reserved.
      </footer>
    </main>
  );
}
