"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  getAdminPageDraft,
  saveAdminPageDraft,
  publishAdminPage,
  unpublishAdminPage,
} from "@/lib/api";

const panelStyle = {
  background: "#111d30",
  border: "1px solid #263b59",
  borderRadius: 12,
  padding: 22,
  marginBottom: 20,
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

const sectionTypes = [
  "text",
  "imageText",
  "featureGrid",
  "stats",
  "cta",
  "faq",
  "team",
  "testimonials",
  "media",
];

const sectionFields = [
  ["heading", "Section heading"],
  ["subheading", "Section subheading"],
  ["body", "Section body", true],
  ["imageUrl", "Image URL"],
  ["imageAlt", "Image description"],
  ["mediaUrl", "Media URL"],
  ["mediaType", "Media type (image or video)"],
  ["buttonLabel", "Button label"],
  ["buttonHref", "Button link"],
];

const itemFields = [
  ["title", "Item title"],
  ["description", "Description", true],
  ["label", "Label"],
  ["value", "Value"],
  ["href", "Link"],
  ["imageUrl", "Image URL"],
  ["imageAlt", "Image description"],
];

function emptyContent(title = "") {
  return {
    title,
    summary: "",
    seoTitle: title,
    seoDescription: "",
    hero: {
      eyebrow: "",
      heading: "",
      subheading: "",
      imageUrl: "",
      imageAlt: "",
      buttonLabel: "",
      buttonHref: "",
    },
    sections: [],
  };
}

function makeEmptyItem() {
  return Object.fromEntries(itemFields.map(([field]) => [field, ""]));
}

function makeEmptySection(type = "text") {
  return {
    type,
    heading: "",
    subheading: "",
    body: "",
    imageUrl: "",
    imageAlt: "",
    mediaUrl: "",
    mediaType: "none",
    buttonLabel: "",
    buttonHref: "",
    items: [],
  };
}

function Field({ label, value, onChange, multiline = false, maxLength = 3000 }) {
  return (
    <label style={{ display: "block", marginBottom: 15 }}>
      <span style={{ display: "block", marginBottom: 7, fontSize: 13 }}>
        {label}
      </span>
      {multiline ? (
        <textarea
          rows={4}
          maxLength={maxLength}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          style={{ ...inputStyle, resize: "vertical" }}
        />
      ) : (
        <input
          type="text"
          maxLength={maxLength}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          style={inputStyle}
        />
      )}
    </label>
  );
}

export default function AdminPageEditor() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

  const [token, setToken] = useState("");
  const [content, setContent] = useState(null);
  const [status, setStatus] = useState("Draft");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
    if (!slug) return;

    const savedToken = localStorage.getItem("adminToken");

    if (!savedToken) {
      setError("Administrator login is required to edit website pages.");
      setLoading(false);
      return;
    }

    setToken(savedToken);

    getAdminPageDraft(slug, savedToken)
      .then((data) => {
        const defaults = emptyContent(
          slug.split("-").map((word) =>
            word.charAt(0).toUpperCase() + word.slice(1)
          ).join(" ")
        );

        setContent({
          ...defaults,
          ...(data.draftContent || {}),
          hero: {
            ...defaults.hero,
            ...(data.draftContent?.hero || {}),
          },
          sections: (data.draftContent?.sections || []).map((section) => ({
            ...section,
            mediaType: ["image", "video", "none"].includes(section.mediaType)
              ? section.mediaType
              : "none",
          })),
        });

        setStatus(data.status || "Draft");
      })
      .catch((err) => {
        setError(err.message || "Could not load this page draft.");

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
  }, [slug]);

  function updateTop(field, value) {
    setContent((current) => ({ ...current, [field]: value }));
    setMessage("");
  }

  function updateHero(field, value) {
    setContent((current) => ({
      ...current,
      hero: { ...current.hero, [field]: value },
    }));
    setMessage("");
  }

  function updateSection(index, field, value) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === index ? { ...section, [field]: value } : section
      ),
    }));
    setMessage("");
  }

  function updateItem(sectionIndex, itemIndex, field, value) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section, i) => {
        if (i !== sectionIndex) return section;

        return {
          ...section,
          items: (section.items || []).map((item, j) =>
            j === itemIndex ? { ...item, [field]: value } : item
          ),
        };
      }),
    }));
    setMessage("");
  }

  function addSection() {
    setContent((current) => ({
      ...current,
      sections: [...current.sections, makeEmptySection()],
    }));
    setMessage("");
  }

  function removeSection(index) {
    setContent((current) => ({
      ...current,
      sections: current.sections.filter((_, i) => i !== index),
    }));
    setMessage("");
  }

  function moveSection(index, direction) {
    setContent((current) => {
      const sections = [...current.sections];
      const target = index + direction;

      if (target < 0 || target >= sections.length) return current;

      [sections[index], sections[target]] = [
        sections[target],
        sections[index],
      ];

      return { ...current, sections };
    });
    setMessage("");
  }

  function addItem(sectionIndex) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === sectionIndex
          ? { ...section, items: [...(section.items || []), makeEmptyItem()] }
          : section
      ),
    }));
  }

  function removeItem(sectionIndex, itemIndex) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === sectionIndex
          ? {
              ...section,
              items: section.items.filter((_, j) => j !== itemIndex),
            }
          : section
      ),
    }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const normalizedContent = {
        ...content,
        sections: (content.sections || []).map((section) => ({
          ...section,
          mediaType: ["image", "video", "none"].includes(section.mediaType)
            ? section.mediaType
            : "none",
        })),
      };

      const result = await saveAdminPageDraft(slug, normalizedContent, token);
      setContent(result.draftContent || content);
      setStatus(result.status || "Draft");
      setMessage(result.message || "Page draft saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save this page draft.");

      if (
        err.message?.includes("401") ||
        err.message?.includes("403")
      ) {
        localStorage.removeItem("adminToken");
        setToken("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!window.confirm(
      "Publish this page? The latest editor content will be saved and made live."
    )) {
      return;
    }

    setPublishing(true);
    setError("");
    setMessage("");

    try {
      const normalizedContent = {
        ...content,
        sections: (content.sections || []).map((section) => ({
          ...section,
          mediaType: ["image", "video", "none"].includes(section.mediaType)
            ? section.mediaType
            : "none",
        })),
      };

      const saved = await saveAdminPageDraft(slug, normalizedContent, token);
      setContent(saved.draftContent || normalizedContent);

      const published = await publishAdminPage(slug, token);
      setStatus(published.status || "Published");
      setMessage(published.message || "Page published successfully.");
    } catch (err) {
      setError(err.message || "Could not publish this page.");

      if (
        err.message?.includes("401") ||
        err.message?.includes("403")
      ) {
        localStorage.removeItem("adminToken");
        setToken("");
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handleUnpublish() {
    if (!window.confirm(
      "Unpublish this page? It will be removed from public access, but its saved draft will be retained."
    )) {
      return;
    }

    setUnpublishing(true);
    setError("");
    setMessage("");

    try {
      const result = await unpublishAdminPage(slug, token);
      setStatus(result.status || "Draft");
      setMessage(result.message || "Page unpublished. Its saved draft has been retained.");
    } catch (err) {
      setError(err.message || "Could not unpublish this page.");

      if (
        err.message?.includes("401") ||
        err.message?.includes("403")
      ) {
        localStorage.removeItem("adminToken");
        setToken("");
      }
    } finally {
      setUnpublishing(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 1050,
        margin: "0 auto",
        padding: "32px 22px 60px",
        color: "#e5e7eb",
        minHeight: "100vh",
      }}
    >
      <Link href="/admin/pages" style={{ color: "#70a8ff" }}>
        ← Back to Page Manager
      </Link>

      <header style={{ margin: "28px 0" }}>
        <p style={{ color: "#4389ff", fontSize: 12, letterSpacing: 2 }}>
          WEBSITE CONTENT MANAGEMENT
        </p>
        <h1 style={{ fontSize: 32, margin: "8px 0" }}>
          Page Editor
        </h1>
        <p style={{ color: "#91a0b7" }}>
          Editing: /{slug}
        </p>
        <p style={{ color: "#91a0b7" }}>
          Status: <strong>{status}</strong>
        </p>
      </header>

      {error && (
        <p role="alert" style={{ background: "#321c25", color: "#ff9999", padding: 14, borderRadius: 8 }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ background: "#123328", color: "#65d6a5", padding: 14, borderRadius: 8 }}>
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading page draft...</p>
      ) : !token ? (
        <section style={panelStyle}>
          <p>Please sign in through the administrator dashboard.</p>
          <Link href="/admin" style={{ color: "#70a8ff" }}>
            Go to Administrator Login
          </Link>
        </section>
      ) : content ? (
        <form onSubmit={handleSave}>
          <section style={panelStyle}>
            <h2 style={{ marginTop: 0 }}>Page Information</h2>
            <Field
              label="Page title"
              value={content.title}
              onChange={(value) => updateTop("title", value)}
              maxLength={200}
            />
            <Field
              label="Page summary"
              value={content.summary}
              onChange={(value) => updateTop("summary", value)}
            />
            <Field
              label="SEO title"
              value={content.seoTitle}
              onChange={(value) => updateTop("seoTitle", value)}
              maxLength={200}
            />
            <Field
              label="SEO description"
              value={content.seoDescription}
              onChange={(value) => updateTop("seoDescription", value)}
              maxLength={500}
            />
          </section>

          <section style={panelStyle}>
            <h2 style={{ marginTop: 0 }}>Hero Section</h2>
            <p style={{ color: "#91a0b7" }}>
              The main introduction displayed at the top of the page.
            </p>
            {[
              ["eyebrow", "Eyebrow text"],
              ["heading", "Main heading"],
              ["subheading", "Subheading", true],
              ["imageUrl", "Image URL"],
              ["imageAlt", "Image description"],
              ["buttonLabel", "Button label"],
              ["buttonHref", "Button link"],
            ].map(([field, label, multiline]) => (
              <Field
                key={field}
                label={label}
                value={content.hero[field]}
                onChange={(value) => updateHero(field, value)}
                multiline={multiline}
              />
            ))}
          </section>

          <section style={panelStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h2 style={{ margin: 0 }}>Page Sections ({content.sections.length})</h2>
                <p style={{ color: "#91a0b7" }}>
                  Add and arrange the content blocks on this page.
                </p>
              </div>
              <button type="button" onClick={addSection} style={buttonStyle}>
                + Add Section
              </button>
            </div>

            {content.sections.map((section, index) => (
              <article
                key={index}
                style={{
                  background: "#0b1423",
                  border: "1px solid #354967",
                  borderRadius: 9,
                  padding: 17,
                  marginTop: 18,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
                  <h3 style={{ margin: 0 }}>Section {index + 1}</h3>
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    <button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)} style={smallButtonStyle}>
                      Move Up
                    </button>
                    <button type="button" disabled={index === content.sections.length - 1} onClick={() => moveSection(index, 1)} style={smallButtonStyle}>
                      Move Down
                    </button>
                    <button type="button" onClick={() => removeSection(index)} style={removeButtonStyle}>
                      Remove
                    </button>
                  </div>
                </div>

                <label style={{ display: "block", marginBottom: 16 }}>
                  <span style={{ display: "block", marginBottom: 7, fontSize: 13 }}>
                    Section type
                  </span>
                  <select
                    value={section.type}
                    onChange={(event) => updateSection(index, "type", event.target.value)}
                    style={inputStyle}
                  >
                    {sectionTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>

                {sectionFields.map(([field, label, multiline]) => (
                  <Field
                    key={field}
                    label={label}
                    value={section[field]}
                    onChange={(value) => updateSection(index, field, value)}
                    multiline={multiline}
                  />
                ))}

                <div style={{ borderTop: "1px solid #263b59", paddingTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <h4 style={{ margin: 0 }}>Section Items ({(section.items || []).length})</h4>
                    <button type="button" onClick={() => addItem(index)} style={smallButtonStyle}>
                      + Add Item
                    </button>
                  </div>

                  {(section.items || []).map((item, itemIndex) => (
                    <div key={itemIndex} style={{ border: "1px solid #263b59", borderRadius: 8, padding: 14, marginTop: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <strong>Item {itemIndex + 1}</strong>
                        <button type="button" onClick={() => removeItem(index, itemIndex)} style={removeButtonStyle}>
                          Remove Item
                        </button>
                      </div>

                      {itemFields.map(([field, label, multiline]) => (
                        <Field
                          key={field}
                          label={label}
                          value={item[field]}
                          onChange={(value) => updateItem(index, itemIndex, field, value)}
                          multiline={multiline}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </article>
            ))}

            {content.sections.length === 0 && (
              <p style={{ color: "#91a0b7", marginTop: 20 }}>
                No sections yet. Use Add Section to start building this page.
              </p>
            )}
          </section>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={saving || publishing || unpublishing}
              style={{ ...buttonStyle, opacity: saving || publishing || unpublishing ? 0.65 : 1 }}
            >
              {saving ? "Saving Draft..." : "Save Draft"}
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={saving || publishing || unpublishing}
              style={{
                ...buttonStyle,
                background: "#15803d",
                border: "1px solid #22a06b",
                opacity: saving || publishing || unpublishing ? 0.65 : 1,
              }}
            >
              {publishing ? "Publishing..." : "Publish Page"}
            </button>

            {status === "Published" ? (
              <button
                type="button"
                onClick={handleUnpublish}
                disabled={saving || publishing || unpublishing}
                style={{
                  ...buttonStyle,
                  background: "#7f1d1d",
                  border: "1px solid #b91c1c",
                  opacity: saving || publishing || unpublishing ? 0.65 : 1,
                }}
              >
                {unpublishing ? "Unpublishing..." : "Unpublish Page"}
              </button>
            ) : null}

            <Link href="/admin/pages" style={{ color: "#70a8ff", alignSelf: "center" }}>
              Cancel / Back to Pages
            </Link>
          </div>

          <p style={{ color: "#91a0b7", fontSize: 13, marginTop: 16 }}>
            Saving stores a draft only. It does not publish changes to the live website.
            Image and media URL fields reference existing media; uploads will be handled
            by a separate Media Library.
          </p>
        </form>
      ) : null}
    </main>
  );
}

const buttonStyle = {
  background: "#2563eb",
  color: "#ffffff",
  border: "1px solid #3b82f6",
  borderRadius: 7,
  padding: "10px 15px",
  fontWeight: 600,
  cursor: "pointer",
};

const smallButtonStyle = {
  background: "#1b3555",
  color: "#dbeafe",
  border: "1px solid #355477",
  borderRadius: 6,
  padding: "7px 10px",
  cursor: "pointer",
};

const removeButtonStyle = {
  background: "#48212a",
  color: "#ffb0b0",
  border: "1px solid #71313d",
  borderRadius: 6,
  padding: "7px 10px",
  cursor: "pointer",
};
