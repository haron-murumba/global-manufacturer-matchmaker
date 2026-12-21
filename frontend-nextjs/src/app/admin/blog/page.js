"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getAdminBlogPosts,
  deleteAdminBlogPost,
} from "@/lib/api";

const panel = {
  background: "#111d30",
  border: "1px solid #263b59",
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
};

export default function AdminBlogManager() {
  const [token, setToken] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState("");

  async function load(savedToken) {
    try {
      const result = await getAdminBlogPosts(savedToken);
      setPosts(result.posts || []);
    } catch (err) {
      setError(err.message || "Could not load blog articles.");
      if (err.message?.includes("401") || err.message?.includes("403")) {
        localStorage.removeItem("adminToken");
        setToken("");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
    const savedToken = localStorage.getItem("adminToken");
    if (!savedToken) {
      setError("Administrator login is required.");
      setLoading(false);
      return;
    }
    setToken(savedToken);
    load(savedToken);
    });
  }, []);

  async function handleDelete(post) {
    if (!window.confirm(
      `Permanently delete "${post.draftContent?.title || post.slug}"? This cannot be undone.`
    )) return;

    setDeleting(post._id);
    setError("");
    setMessage("");

    try {
      const result = await deleteAdminBlogPost(post._id, token);
      setMessage(result.message || "Article deleted.");
      setPosts((current) => current.filter((item) => item._id !== post._id));
    } catch (err) {
      setError(err.message || "Could not delete article.");
    } finally {
      setDeleting("");
    }
  }

  const published = posts.filter((post) => post.status === "Published").length;
  const drafts = posts.length - published;

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 22px 60px", color: "#e5e7eb", minHeight: "100vh" }}>
      <Link href="/admin" style={{ color: "#70a8ff", textDecoration: "none" }}>
        ← Back to Admin Dashboard
      </Link>

      <header style={{ margin: "28px 0" }}>
        <p style={{ color: "#4389ff", fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>
          WEBSITE CONTENT MANAGEMENT
        </p>
        <h1 style={{ fontSize: 32, margin: "8px 0" }}>Blog & Insights</h1>
        <p style={{ color: "#91a0b7" }}>
          Create and manage articles. Draft changes are not visible publicly until published.
        </p>
      </header>

      {error && <p role="alert" style={{ background: "#321c25", color: "#ff9999", padding: 14, borderRadius: 8 }}>{error}</p>}
      {message && <p role="status" style={{ background: "#123328", color: "#65d6a5", padding: 14, borderRadius: 8 }}>{message}</p>}

      {loading ? <p>Loading articles...</p> : !token ? (
        <section style={panel}>
          <p>Please sign in through the administrator dashboard.</p>
          <Link href="/admin" style={{ color: "#70a8ff" }}>Administrator Login</Link>
        </section>
      ) : (
        <>
          <section style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 22 }}>
            <div style={{ ...panel, flex: 1, minWidth: 130, margin: 0 }}>
              <small style={{ color: "#91a0b7" }}>Total articles</small>
              <h2 style={{ margin: "8px 0 0" }}>{posts.length}</h2>
            </div>
            <div style={{ ...panel, flex: 1, minWidth: 130, margin: 0 }}>
              <small style={{ color: "#91a0b7" }}>Published</small>
              <h2 style={{ margin: "8px 0 0", color: "#65d6a5" }}>{published}</h2>
            </div>
            <div style={{ ...panel, flex: 1, minWidth: 130, margin: 0 }}>
              <small style={{ color: "#91a0b7" }}>Drafts</small>
              <h2 style={{ margin: "8px 0 0" }}>{drafts}</h2>
            </div>
          </section>

          <div style={{ marginBottom: 22 }}>
            <Link href="/admin/blog/new" style={{ display: "inline-block", background: "#2563eb", color: "white", padding: "12px 18px", borderRadius: 7, textDecoration: "none", fontWeight: 600 }}>
              + Create Article
            </Link>
          </div>

          {posts.length === 0 ? (
            <section style={panel}>
              <h2>No articles yet</h2>
              <p style={{ color: "#91a0b7" }}>Create your first article draft to get started.</p>
            </section>
          ) : posts.map((post) => (
            <section key={post._id} style={panel}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 15, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>
                    {post.draftContent?.title || "Untitled article"}
                  </h2>
                  <p style={{ color: "#91a0b7", margin: "4px 0" }}>/{post.slug}</p>
                  <span style={{
                    display: "inline-block",
                    marginTop: 8,
                    padding: "5px 10px",
                    borderRadius: 20,
                    fontSize: 12,
                    background: post.status === "Published" ? "#123328" : "#29364a",
                    color: post.status === "Published" ? "#65d6a5" : "#cbd5e1",
                  }}>
                    {post.status}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Link href={`/admin/blog/${post._id}`} style={{ color: "#70a8ff", padding: 9 }}>Edit Article</Link>
                  <button onClick={() => handleDelete(post)} disabled={deleting === post._id} style={{ background: "#5b2530", color: "#ffd1d1", border: 0, borderRadius: 7, padding: "9px 12px", cursor: "pointer" }}>
                    {deleting === post._id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
              <small style={{ color: "#71839e" }}>
                Last updated: {post.updatedAt ? new Date(post.updatedAt).toLocaleString() : "Not available"}
              </small>
            </section>
          ))}
        </>
      )}
    </main>
  );
}
