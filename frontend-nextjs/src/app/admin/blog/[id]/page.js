"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  getAdminBlogPost,
  saveAdminBlogDraft,
  publishAdminBlogPost,
  unpublishAdminBlogPost,
  deleteAdminBlogPost,
} from "@/lib/api";

const panel = {
  background: "#111d30",
  border: "1px solid #263b59",
  borderRadius: 12,
  padding: 22,
  marginBottom: 18,
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  background: "#0b1423",
  color: "#e5e7eb",
  border: "1px solid #354967",
  borderRadius: 7,
  padding: "11px 13px",
  fontSize: 14,
};

function Field({ label, value, onChange, multiline = false, maxLength = 3000, required = false }) {
  return (
    <label style={{ display: "block", marginBottom: 17 }}>
      <span style={{ display: "block", marginBottom: 7, fontSize: 13, fontWeight: 600 }}>{label}</span>
      {multiline ? (
        <textarea required={required} rows={7} maxLength={maxLength} value={value || ""} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }} />
      ) : (
        <input required={required} maxLength={maxLength} value={value || ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} />
      )}
    </label>
  );
}

export default function AdminBlogEditor() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const [token, setToken] = useState("");
  const [content, setContent] = useState(null);
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState("Draft");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
    const saved = localStorage.getItem("adminToken");
    if (!saved) {
      setError("Administrator login is required.");
      setLoading(false);
      return;
    }
    setToken(saved);

    getAdminBlogPost(id, saved).then((result) => {
      const post = result.post;
      setSlug(post.slug || "");
      setStatus(post.status || "Draft");
      setContent({
        title: "",
        category: "",
        tags: [],
        summary: "",
        body: "",
        featuredImageUrl: "",
        featuredImageAlt: "",
        seoTitle: "",
        seoDescription: "",
        ...(post.draftContent || {}),
      });
    }).catch((err) => {
      setError(err.message || "Could not load article.");
    }).finally(() => setLoading(false));
    });
  }, [id]);

  function update(field, value) {
    setContent((current) => ({ ...current, [field]: value }));
  }

  async function handleSave(event) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await saveAdminBlogDraft(
        id,
        slug.trim().toLowerCase(),
        {
          ...content,
          tags: Array.isArray(content.tags) ? content.tags : [],
        },
        token
      );
      setContent(result.post?.draftContent || content);
      setSlug(result.post?.slug || slug);
      setStatus(result.post?.status || status);
      setMessage(result.message || "Draft saved successfully.");
      return true;
    } catch (err) {
      setError(err.message || "Could not save article draft.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!window.confirm("Publish this article and make it visible on the public website?")) return;
    setError("");
    setMessage("");

    const saved = await handleSave();
    if (!saved) return;

    setBusy(true);
    try {
      const result = await publishAdminBlogPost(id, token);
      setStatus("Published");
      setMessage(result.message || "Article published.");
    } catch (err) {
      setError(err.message || "Could not publish article.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnpublish() {
    if (!window.confirm("Unpublish this article? Its draft will be retained.")) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await unpublishAdminBlogPost(id, token);
      setStatus("Draft");
      setMessage(result.message || "Article unpublished.");
    } catch (err) {
      setError(err.message || "Could not unpublish article.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Permanently delete this article? This cannot be undone.")) return;
    setBusy(true);
    try {
      await deleteAdminBlogPost(id, token);
      router.push("/admin/blog");
    } catch (err) {
      setError(err.message || "Could not delete article.");
      setBusy(false);
    }
  }

  if (loading) return <main style={{ padding: 35, color: "#e5e7eb" }}>Loading article...</main>;
  if (!content) return <main style={{ padding: 35, color: "#e5e7eb" }}><p role="alert">{error || "Article not found."}</p><Link href="/admin/blog" style={{ color: "#70a8ff" }}>Back to Blog Manager</Link></main>;

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "32px 22px 60px", color: "#e5e7eb", minHeight: "100vh" }}>
      <Link href="/admin/blog" style={{ color: "#70a8ff", textDecoration: "none" }}>← Back to Blog Manager</Link>
      <header style={{ margin: "25px 0" }}>
        <p style={{ color: "#4389ff", fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>BLOG CONTENT EDITOR</p>
        <h1 style={{ fontSize: 30, margin: "8px 0" }}>Edit Article</h1>
        <p style={{ color: "#91a0b7" }}>Status: {status}. Save changes as a draft or explicitly publish them.</p>
      </header>

      {error && <p role="alert" style={{ background: "#321c25", color: "#ff9999", padding: 13, borderRadius: 8 }}>{error}</p>}
      {message && <p role="status" style={{ background: "#123328", color: "#65d6a5", padding: 13, borderRadius: 8 }}>{message}</p>}

      <form onSubmit={handleSave}>
        <section style={panel}>
          <h2>Article Content</h2>
          <Field label="Article title" value={content.title} onChange={(v) => update("title", v)} maxLength={200} required />
          <Field label="URL slug" value={slug} onChange={setSlug} maxLength={120} />
          <Field label="Category" value={content.category} onChange={(v) => update("category", v)} maxLength={100} />
          <Field label="Tags (comma-separated)" value={(content.tags || []).join(", ")} onChange={(v) => update("tags", v.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20))} maxLength={1100} />
          <Field label="Article summary" value={content.summary} onChange={(v) => update("summary", v)} multiline maxLength={3000} />
          <Field label="Article body" value={content.body} onChange={(v) => update("body", v)} multiline maxLength={50000} />
          <p style={{ color: "#91a0b7", fontSize: 12 }}>Article body is plain text. Use line breaks to structure paragraphs. HTML is not rendered.</p>
        </section>

        <section style={panel}>
          <h2>Featured Image</h2>
          <Field label="Public image URL (HTTPS)" value={content.featuredImageUrl} onChange={(v) => update("featuredImageUrl", v)} maxLength={1000} />
          <Field label="Image description (alt text)" value={content.featuredImageAlt} onChange={(v) => update("featuredImageAlt", v)} maxLength={300} />
          {content.featuredImageUrl && (
            <img src={content.featuredImageUrl} alt={content.featuredImageAlt || "Article featured image preview"} style={{ display: "block", maxWidth: "100%", maxHeight: 260, objectFit: "contain", borderRadius: 8 }} />
          )}
          <p style={{ color: "#91a0b7", fontSize: 12 }}>Use a publicly accessible HTTPS image URL. Direct media uploads are not yet connected to this editor.</p>
        </section>

        <section style={panel}>
          <h2>Search Engine Information</h2>
          <Field label="SEO title" value={content.seoTitle} onChange={(v) => update("seoTitle", v)} maxLength={200} />
          <Field label="SEO description" value={content.seoDescription} onChange={(v) => update("seoDescription", v)} maxLength={500} multiline />
        </section>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="submit" disabled={busy} style={{ background: "#2563eb", color: "white", border: 0, borderRadius: 7, padding: "12px 18px", fontWeight: 600, cursor: "pointer" }}>
            {busy ? "Saving..." : "Save Draft"}
          </button>
          <button type="button" disabled={busy} onClick={handlePublish} style={{ background: "#16845b", color: "white", border: 0, borderRadius: 7, padding: "12px 18px", fontWeight: 600, cursor: "pointer" }}>
            Publish Article
          </button>
          {status === "Published" && (
            <button type="button" disabled={busy} onClick={handleUnpublish} style={{ background: "#9a6417", color: "white", border: 0, borderRadius: 7, padding: "12px 18px", fontWeight: 600, cursor: "pointer" }}>
              Unpublish
            </button>
          )}
          <button type="button" disabled={busy} onClick={handleDelete} style={{ background: "#5b2530", color: "#ffd1d1", border: 0, borderRadius: 7, padding: "12px 18px", cursor: "pointer" }}>
            Delete Article
          </button>
        </div>
      </form>
    </main>
  );
}
