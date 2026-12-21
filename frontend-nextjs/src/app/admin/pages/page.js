"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getAdminPages,
  createAdminPageDraft,
  deleteAdminPage,
} from "@/lib/api";

const panelStyle = {
  background: "#111d30",
  border: "1px solid #263b59",
  borderRadius: 12,
  padding: 22,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  background: "#0b1423",
  color: "#e5e7eb",
  border: "1px solid #354967",
  borderRadius: 7,
  padding: "12px 13px",
  fontSize: 14,
};

const buttonStyle = {
  background: "#2563eb",
  color: "#ffffff",
  border: 0,
  borderRadius: 7,
  padding: "11px 17px",
  fontWeight: 600,
  cursor: "pointer",
};

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminPagesManager() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [pages, setPages] = useState([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingSlug, setDeletingSlug] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
    const savedToken = localStorage.getItem("adminToken");

    if (!savedToken) {
      setError("Administrator login is required to manage website pages.");
      setLoading(false);
      return;
    }

    setToken(savedToken);

    getAdminPages(savedToken)
      .then((data) => setPages(data.pages || []))
      .catch((err) => {
        setError(err.message || "Could not load website pages.");

        if (
          err.message?.includes("401") ||
          err.message?.includes("403")
        ) {
          localStorage.removeItem("adminToken");
          setToken("");
        }
      })
      .finally(() => setLoading(false));
    });
  }, []);

  function handleTitleChange(value) {
    setTitle(value);

    if (!slugEdited) {
      setSlug(makeSlug(value));
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const cleanSlug = makeSlug(slug);

    if (!title.trim() || !cleanSlug) {
      setError("Enter a page title and a valid page slug.");
      return;
    }

    setCreating(true);

    try {
      await createAdminPageDraft(
        cleanSlug,
        {
          title: title.trim(),
          summary: "",
          seoTitle: title.trim(),
          seoDescription: "",
          sections: [],
        },
        token
      );

      router.push(`/admin/pages/${encodeURIComponent(cleanSlug)}`);
    } catch (err) {
      setError(err.message || "Could not create the page draft.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(page) {
    const pageTitle =
      page.draftContent?.title ||
      page.publishedContent?.title ||
      page.slug
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

    const confirmed = window.confirm(
      `Permanently delete "${pageTitle}" (/${page.slug})? This cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingSlug(page.slug);

    try {
      const result = await deleteAdminPage(page.slug, token);
      setPages((current) =>
        current.filter((item) => item.slug !== page.slug)
      );
      setMessage(result.message || "Page deleted successfully.");
    } catch (err) {
      setError(err.message || "Could not delete this page.");
    } finally {
      setDeletingSlug("");
    }
  }

  return (
    <main
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: "32px 22px 60px",
        color: "#e5e7eb",
        minHeight: "100vh",
      }}
    >
      <Link
        href="/admin"
        style={{ color: "#70a8ff", textDecoration: "none" }}
      >
        ← Back to Admin Dashboard
      </Link>

      <header style={{ margin: "28px 0" }}>
        <p
          style={{
            color: "#4389ff",
            fontSize: 12,
            letterSpacing: 2,
            fontWeight: 700,
          }}
        >
          WEBSITE CONTENT MANAGEMENT
        </p>

        <h1 style={{ fontSize: 32, margin: "8px 0" }}>
          Page Manager
        </h1>

        <p style={{ color: "#91a0b7" }}>
          Create and manage website pages. Changes remain drafts until
          separately published.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          style={{
            background: "#321c25",
            color: "#ff9999",
            padding: 14,
            borderRadius: 8,
          }}
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          style={{
            background: "#123328",
            color: "#65d6a5",
            padding: 14,
            borderRadius: 8,
          }}
        >
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading website pages...</p>
      ) : !token ? (
        <section style={panelStyle}>
          <p>Please sign in through the administrator dashboard.</p>
          <Link href="/admin" style={{ color: "#70a8ff" }}>
            Go to Administrator Login
          </Link>
        </section>
      ) : (
        <>
          <section style={{ ...panelStyle, marginBottom: 24 }}>
            <h2 style={{ marginTop: 0 }}>Create a Website Page</h2>
            <p style={{ color: "#91a0b7" }}>
              Create a draft page with a unique URL slug.
            </p>

            <form onSubmit={handleCreate}>
              <label style={{ display: "block", marginBottom: 16 }}>
                <span style={{ display: "block", marginBottom: 7 }}>
                  Page title
                </span>
                <input
                  value={title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  maxLength={200}
                  placeholder="e.g. Services"
                  required
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "block", marginBottom: 18 }}>
                <span style={{ display: "block", marginBottom: 7 }}>
                  URL slug
                </span>
                <input
                  value={slug}
                  onChange={(event) => {
                    setSlug(event.target.value);
                    setSlugEdited(true);
                  }}
                  maxLength={100}
                  placeholder="e.g. services"
                  required
                  style={inputStyle}
                />
                <small style={{ color: "#91a0b7" }}>
                  Page URL: /{makeSlug(slug) || "your-page"}
                </small>
              </label>

              <button
                type="submit"
                disabled={creating}
                style={{
                  ...buttonStyle,
                  opacity: creating ? 0.65 : 1,
                }}
              >
                {creating ? "Creating draft..." : "Create Page Draft"}
              </button>
            </form>
          </section>

          <section style={panelStyle}>
            <h2 style={{ marginTop: 0 }}>
              Existing Pages ({pages.length})
            </h2>

            {pages.length === 0 ? (
              <p style={{ color: "#91a0b7" }}>
                No CMS pages have been created yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {pages.map((page) => (
                  <article
                    key={page.slug}
                    style={{
                      background: "#0b1423",
                      border: "1px solid #263b59",
                      borderRadius: 9,
                      padding: 17,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>
                        {page.draftContent?.title ||
                          page.publishedContent?.title ||
                          (page.slug === "about-us"
                            ? "About Us"
                            : page.slug
                                .split("-")
                                .map((word) =>
                                  word.charAt(0).toUpperCase() + word.slice(1)
                                )
                                .join(" "))}
                      </h3>
                      <p
                        style={{
                          color: "#91a0b7",
                          margin: 0,
                          fontSize: 13,
                        }}
                      >
                        /{page.slug}
                      </p>
                      <p style={{ margin: "8px 0 0", fontSize: 13 }}>
                        Status:{" "}
                        <strong
                          style={{
                            color:
                              page.status === "Published"
                                ? "#65d6a5"
                                : "#f2c879",
                          }}
                        >
                          {page.status || "Draft"}
                        </strong>
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                      <Link
                        href={`/admin/pages/${encodeURIComponent(page.slug)}`}
                        style={{
                          color: "#ffffff",
                          background: "#1d4ed8",
                          padding: "9px 14px",
                          borderRadius: 7,
                          textDecoration: "none",
                          fontWeight: 600,
                        }}
                      >
                        Edit Page →
                      </Link>

                      {![
                        "about-us",
                        "careers",
                        "clients-partners",
                        "contact-us",
                        "frequently-asked-questions",
                        "our-services",
                        "privacy-policy",
                        "terms-of-service",
                        "testimonials-reviews",
                      ].includes(page.slug) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(page)}
                          disabled={Boolean(deletingSlug)}
                          style={{
                            color: "#ffffff",
                            background: "#991b1b",
                            border: 0,
                            padding: "9px 14px",
                            borderRadius: 7,
                            fontWeight: 600,
                            cursor: deletingSlug ? "not-allowed" : "pointer",
                            opacity: deletingSlug ? 0.65 : 1,
                          }}
                        >
                          {deletingSlug === page.slug ? "Deleting..." : "Delete"}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <p style={{ marginTop: 22 }}>
            <Link
              href="/admin/homepage"
              style={{ color: "#70a8ff" }}
            >
              Manage Homepage Content →
            </Link>
          </p>
        </>
      )}
    </main>
  );
}
