"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createAdminBlogPost } from "@/lib/api";

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  background: "#0b1423",
  color: "#e5e7eb",
  border: "1px solid #354967",
  borderRadius: 7,
  padding: "12px 13px",
  fontSize: 14,
};

function makeSlug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function NewBlogArticle() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
    const saved = localStorage.getItem("adminToken");
    if (saved) setToken(saved);
    else setError("Administrator login is required.");
    });
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setError("");

    const cleanSlug = makeSlug(slug);
    if (!title.trim() || !cleanSlug) {
      setError("Enter a title and valid URL slug.");
      return;
    }

    setCreating(true);
    try {
      const result = await createAdminBlogPost(cleanSlug, {
        title: title.trim(),
        category: "",
        tags: [],
        summary: "",
        body: "",
        featuredImageUrl: "",
        featuredImageAlt: "",
        seoTitle: title.trim(),
        seoDescription: "",
      }, token);

      router.push(`/admin/blog/${result.post._id}`);
    } catch (err) {
      setError(err.message || "Could not create article draft.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main style={{ maxWidth: 850, margin: "0 auto", padding: "32px 22px 60px", color: "#e5e7eb", minHeight: "100vh" }}>
      <Link href="/admin/blog" style={{ color: "#70a8ff", textDecoration: "none" }}>← Back to Blog Manager</Link>
      <h1 style={{ marginTop: 30 }}>Create Blog Article</h1>
      <p style={{ color: "#91a0b7" }}>Create a draft first. You can add the article content before publishing.</p>

      {error && <p role="alert" style={{ color: "#ff9999", background: "#321c25", padding: 12, borderRadius: 7 }}>{error}</p>}

      <form onSubmit={handleCreate} style={{ background: "#111d30", border: "1px solid #263b59", borderRadius: 12, padding: 22 }}>
        <label style={{ display: "block", marginBottom: 18 }}>
          <span style={{ display: "block", marginBottom: 7 }}>Article title</span>
          <input required maxLength={200} value={title} onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) setSlug(makeSlug(e.target.value));
          }} style={inputStyle} placeholder="Enter article title" />
        </label>

        <label style={{ display: "block", marginBottom: 18 }}>
          <span style={{ display: "block", marginBottom: 7 }}>URL slug</span>
          <input required maxLength={120} value={slug} onChange={(e) => {
            setSlug(e.target.value);
            setSlugEdited(true);
          }} style={inputStyle} placeholder="article-url-slug" />
          <small style={{ color: "#91a0b7" }}>Public URL: /blog/{makeSlug(slug) || "article-url-slug"}</small>
        </label>

        <button disabled={!token || creating} type="submit" style={{ background: "#2563eb", color: "white", border: 0, borderRadius: 7, padding: "12px 18px", fontWeight: 600, cursor: "pointer" }}>
          {creating ? "Creating..." : "Create Article Draft"}
        </button>
      </form>
    </main>
  );
}
