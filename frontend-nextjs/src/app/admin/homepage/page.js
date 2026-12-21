"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getAdminHomepageContent,
  saveAdminHomepageDraft,
  publishAdminHomepageContent,
} from "@/lib/api";

const sections = [
  {
    title: "Navigation",
    description: "Manage the links displayed in the homepage navigation.",
    arrays: [
      { path: "navigation.items", label: "Navigation links", fields: ["title", "href"] },
    ],
  },
  {
    title: "Hero Section",
    description: "Manage the main homepage headline, introduction and calls to action.",
    fields: [
      ["hero.eyebrow", "Eyebrow text"],
      ["hero.titleLine1", "First headline line"],
      ["hero.titleLine2", "Second headline line"],
      ["hero.description", "Hero description", true],
      ["hero.primaryCtaLabel", "Primary button label"],
      ["hero.primaryCtaHref", "Primary button link"],
      ["hero.secondaryCtaLabel", "Secondary button label"],
      ["hero.secondaryCtaHref", "Secondary button link"],
    ],
    arrays: [
      { path: "hero.trustIndicators", label: "Trust indicators", fields: ["title"] },
    ],
  },
  {
    title: "Account Types",
    description: "Manage customer and manufacturer registration cards.",
    fields: [
      ["accountTypes.heading", "Section heading"],
      ["accountTypes.subtitle", "Section subtitle", true],
    ],
    arrays: [
      {
        path: "accountTypes.items",
        label: "Account cards",
        fields: ["title", "description", "label", "href", "note"],
      },
    ],
  },
  {
    title: "How It Works",
    description: "Manage the steps explaining the GMM sourcing process.",
    fields: [
      ["howItWorks.heading", "Section heading"],
      ["howItWorks.subtitle", "Section subtitle", true],
    ],
    arrays: [
      {
        path: "howItWorks.items",
        label: "Process steps",
        fields: ["number", "title", "description"],
      },
    ],
  },
  {
    title: "Benefits",
    description: "Manage the benefits presented to prospective customers.",
    fields: [
      ["benefits.heading", "Section heading"],
      ["benefits.subtitle", "Section subtitle", true],
    ],
    arrays: [
      {
        path: "benefits.items",
        label: "Benefits",
        fields: ["title", "description"],
      },
    ],
  },
  {
    title: "Capabilities",
    description: "Manage the capabilities and features presented on the homepage.",
    fields: [
      ["capabilities.heading", "Section heading"],
      ["capabilities.subtitle", "Section subtitle", true],
    ],
    arrays: [
      {
        path: "capabilities.items",
        label: "Capabilities",
        fields: ["number", "title", "description", "note"],
      },
    ],
  },
  {
    title: "Sourcing Information",
    description: "Manage the sourcing explanation, call to action and supporting facts.",
    fields: [
      ["sourcing.eyebrow", "Eyebrow text"],
      ["sourcing.heading", "Section heading"],
      ["sourcing.description", "Description", true],
      ["sourcing.buttonLabel", "Button label"],
      ["sourcing.buttonHref", "Button link"],
    ],
    arrays: [
      {
        path: "sourcing.facts",
        label: "Supporting facts",
        fields: ["title", "description"],
      },
    ],
  },
  {
    title: "Business Model",
    description: "Manage the proposed pricing and business proposition.",
    fields: [
      ["businessModel.label", "Section label"],
      ["businessModel.heading", "Pricing heading"],
      ["businessModel.description", "Pricing explanation", true],
    ],
  },
  {
    title: "Frequently Asked Questions",
    description: "Manage the questions and answers displayed on the homepage.",
    fields: [
      ["faqs.heading", "Section heading"],
      ["faqs.subtitle", "Section subtitle", true],
    ],
    arrays: [
      {
        path: "faqs.items",
        label: "FAQs",
        fields: ["question", "answer"],
      },
    ],
  },
  {
    title: "Final Call to Action",
    description: "Manage the closing homepage invitation.",
    fields: [
      ["cta.heading", "Heading"],
      ["cta.description", "Description", true],
      ["cta.buttonLabel", "Button label"],
      ["cta.buttonHref", "Button link"],
    ],
  },
  {
    title: "Footer",
    description: "Manage the copyright notice and footer links.",
    fields: [
      ["footer.copyrightText", "Copyright text"],
    ],
    arrays: [
      {
        path: "footer.links",
        label: "Footer links",
        fields: ["title", "href"],
      },
    ],
  },
];

const fieldStyle = {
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

const panelStyle = {
  background: "#111d30",
  border: "1px solid #263b59",
  borderRadius: 12,
  padding: 22,
  marginBottom: 20,
};

function readPath(object, path) {
  return path.split(".").reduce(
    (value, key) => value?.[key],
    object
  );
}

function updatePath(object, path, value) {
  const keys = path.split(".");
  const result = { ...object };
  let source = object;
  let target = result;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      target[key] = value;
      return;
    }

    const current = source?.[key];
    const next = Array.isArray(current)
      ? [...current]
      : { ...(current || {}) };

    target[key] = next;
    source = current;
    target = next;
  });

  return result;
}

function emptyItem(fields) {
  return Object.fromEntries(fields.map((field) => [field, ""]));
}

export default function AdminHomepageEditor() {
  const [token, setToken] = useState("");
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("Draft");

  useEffect(() => {
    Promise.resolve().then(() => {
    const savedToken = localStorage.getItem("adminToken");

    if (!savedToken) {
      setError("Administrator login is required to manage website content.");
      setLoading(false);
      return;
    }

    setToken(savedToken);

    getAdminHomepageContent(savedToken)
      .then((data) => {
        setContent(data.draftContent || {});
        setStatus(data.status || "Draft");
      })
      .catch((err) => {
        setError(err.message || "Could not load homepage content.");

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

  function changeValue(path, value) {
    setContent((current) => updatePath(current, path, value));
    setMessage("");
  }

  function changeArrayItem(path, index, field, value) {
    const currentItems = readPath(content, path) || [];
    const updatedItems = currentItems.map((item, itemIndex) =>
      itemIndex === index
        ? { ...item, [field]: value }
        : item
    );

    changeValue(path, updatedItems);
  }

  function addArrayItem(path, fields) {
    const currentItems = readPath(content, path) || [];
    changeValue(path, [...currentItems, emptyItem(fields)]);
  }

  function removeArrayItem(path, index) {
    const currentItems = readPath(content, path) || [];
    changeValue(
      path,
      currentItems.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const result = await saveAdminHomepageDraft(content, token);
      setContent(result.draftContent || content);
      setStatus(result.status || "Draft");
      setMessage(result.message || "Homepage draft saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save homepage draft.");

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
    const confirmed = window.confirm(
      "Publish the current homepage content? This will replace the live homepage."
    );

    if (!confirmed) return;

    setPublishing(true);
    setError("");
    setMessage("");

    try {
      const saved = await saveAdminHomepageDraft(content, token);
      setContent(saved.draftContent || content);

      const result = await publishAdminHomepageContent(token);

      setStatus(result.status || "Published");
      setMessage(
        result.message || "Homepage published successfully."
      );
    } catch (err) {
      setError(err.message || "Could not publish the homepage.");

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

  function renderField(path, label, multiline = false) {
    const value = readPath(content, path) || "";

    return (
      <label
        key={path}
        style={{ display: "block", marginBottom: 17 }}
      >
        <span style={{ display: "block", marginBottom: 7, fontSize: 13 }}>
          {label}
        </span>

        {multiline ? (
          <textarea
            rows={4}
            maxLength={3000}
            value={value}
            onChange={(event) => changeValue(path, event.target.value)}
            style={{ ...fieldStyle, resize: "vertical" }}
          />
        ) : (
          <input
            type="text"
            maxLength={3000}
            value={value}
            onChange={(event) => changeValue(path, event.target.value)}
            style={fieldStyle}
          />
        )}
      </label>
    );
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
          Homepage Editor
        </h1>

        <p style={{ color: "#91a0b7" }}>
          Manage homepage text, links, calls to action and content lists.
        </p>

        <p style={{ color: "#91a0b7" }}>
          Current publishing status: <strong>{status}</strong>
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
        <p>Loading homepage content...</p>
      ) : !token ? (
        <section style={panelStyle}>
          <p>Please sign in through the administrator dashboard.</p>
          <Link href="/admin" style={{ color: "#70a8ff" }}>
            Go to Administrator Login
          </Link>
        </section>
      ) : content ? (
        <form onSubmit={handleSave}>
          {sections.map((section) => (
            <section key={section.title} style={panelStyle}>
              <h2 style={{ marginTop: 0, fontSize: 21 }}>
                {section.title}
              </h2>

              <p style={{ color: "#91a0b7", marginBottom: 22 }}>
                {section.description}
              </p>

              {section.fields?.map(([path, label, multiline]) =>
                renderField(path, label, multiline)
              )}

              {section.arrays?.map((arrayConfig) => {
                const items = readPath(content, arrayConfig.path) || [];

                return (
                  <div
                    key={arrayConfig.path}
                    style={{
                      borderTop: "1px solid #263b59",
                      marginTop: 20,
                      paddingTop: 18,
                    }}
                  >
                    <h3 style={{ fontSize: 16 }}>
                      {arrayConfig.label} ({items.length})
                    </h3>

                    {items.map((item, index) => (
                      <div
                        key={`${arrayConfig.path}-${index}`}
                        style={{
                          background: "#0b1423",
                          border: "1px solid #263b59",
                          borderRadius: 9,
                          padding: 16,
                          marginBottom: 14,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 14,
                          }}
                        >
                          <strong>
                            {arrayConfig.label.slice(0, -1)} {index + 1}
                          </strong>

                          <button
                            type="button"
                            onClick={() =>
                              removeArrayItem(arrayConfig.path, index)
                            }
                            style={{
                              background: "#48212a",
                              color: "#ffb0b0",
                              border: "1px solid #71313d",
                              borderRadius: 6,
                              padding: "7px 10px",
                              cursor: "pointer",
                            }}
                          >
                            Remove
                          </button>
                        </div>

                        {arrayConfig.fields.map((field) => {
                          const multiline = [
                            "description",
                            "answer",
                            "note",
                          ].includes(field);

                          return (
                            <label
                              key={field}
                              style={{
                                display: "block",
                                marginBottom: 13,
                              }}
                            >
                              <span
                                style={{
                                  display: "block",
                                  marginBottom: 6,
                                  fontSize: 13,
                                  textTransform: "capitalize",
                                }}
                              >
                                {field.replace(/([A-Z])/g, " $1")}
                              </span>

                              {multiline ? (
                                <textarea
                                  rows={3}
                                  maxLength={3000}
                                  value={item[field] || ""}
                                  onChange={(event) =>
                                    changeArrayItem(
                                      arrayConfig.path,
                                      index,
                                      field,
                                      event.target.value
                                    )
                                  }
                                  style={{
                                    ...fieldStyle,
                                    resize: "vertical",
                                  }}
                                />
                              ) : (
                                <input
                                  type="text"
                                  maxLength={3000}
                                  value={item[field] || ""}
                                  onChange={(event) =>
                                    changeArrayItem(
                                      arrayConfig.path,
                                      index,
                                      field,
                                      event.target.value
                                    )
                                  }
                                  style={fieldStyle}
                                />
                              )}
                            </label>
                          );
                        })}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        addArrayItem(arrayConfig.path, arrayConfig.fields)
                      }
                      style={{
                        background: "#17365c",
                        color: "#c6ddff",
                        border: "1px solid #315b8d",
                        borderRadius: 7,
                        padding: "9px 13px",
                        cursor: "pointer",
                      }}
                    >
                      + Add {arrayConfig.label.slice(0, -1)}
                    </button>
                  </div>
                );
              })}
            </section>
          ))}

          <section style={panelStyle}>
            <button
              type="submit"
              disabled={saving || publishing}
              style={{
                background: "#2563eb",
                color: "#fff",
                border: 0,
                borderRadius: 7,
                padding: "13px 22px",
                fontWeight: 700,
                cursor: saving || publishing ? "wait" : "pointer",
              }}
            >
              {saving ? "Saving Draft..." : "Save Homepage Draft"}
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={saving || publishing}
              style={{
                background: "#15803d",
                color: "#fff",
                border: 0,
                borderRadius: 7,
                padding: "13px 22px",
                marginLeft: 12,
                fontWeight: 700,
                cursor: saving || publishing ? "wait" : "pointer",
              }}
            >
              {publishing ? "Publishing..." : "Publish Homepage"}
            </button>

            <p style={{ color: "#f5bd63", marginTop: 18, fontSize: 13 }}>
              Saving a draft does not change the live homepage. Publishing
              replaces the live homepage and requires confirmation.
            </p>
          </section>
        </form>
      ) : (
        <p>Homepage content could not be loaded.</p>
      )}
    </main>
  );
}
