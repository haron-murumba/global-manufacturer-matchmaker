
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  adminLogin,
  getPendingManufacturers,
  getManufacturerVerificationDocument,
  reviewManufacturer,
  generateManufacturerActivationToken,
  getManufacturersAwaitingActivation,
  getProjects,
  deleteProject,
  getManufacturers,
  getRFQs,
  reviewManufacturerCapabilityEvidence,
} from "@/lib/api";


export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [manufacturers, setManufacturers] = useState([]);
  const [awaitingActivation, setAwaitingActivation] = useState([]);
  const [documentLinks, setDocumentLinks] = useState({});

  const [projects, setProjects] = useState([]);
  const [deletingProjectId, setDeletingProjectId] = useState("");
  const [verifiedManufacturers, setVerifiedManufacturers] = useState([]);
  const [rfqs, setRfqs] = useState([]);



  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [activationToken, setActivationToken] = useState("");
  const [activationEmail, setActivationEmail] = useState("");
  const [capabilityReviewNotes, setCapabilityReviewNotes] = useState({});

  async function loadPending(currentToken) {
    setLoading(true);
    setError("");

    try {


      const [pendingData, activationData] = await Promise.all([
  getPendingManufacturers(currentToken),
  getManufacturersAwaitingActivation(currentToken),
]);

setManufacturers(pendingData.manufacturers || []);
setAwaitingActivation(activationData.manufacturers || []);

try {
  const [projectsData, manufacturersData, rfqData] =
        await Promise.all([
          getProjects(currentToken),
          getManufacturers(),
          getRFQs(currentToken),
        ]);

      setProjects(projectsData.projects || []);
      setVerifiedManufacturers(manufacturersData.manufacturers || []);
      setRfqs(rfqData.rfqs || []);
    } catch (dashboardError) {
      console.error("Dashboard statistics could not load:", dashboardError);
    }

      setManufacturers(pendingData.manufacturers || []);
      setAwaitingActivation(activationData.manufacturers || []);
    } catch (err) {
      setError(err.message || "Could not load pending manufacturers.");

      if (err.message?.includes("401") || err.message?.includes("403")) {
        localStorage.removeItem("adminToken");
        setToken("");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedToken = localStorage.getItem("adminToken");

    if (savedToken) {
      Promise.resolve().then(() => {
        setToken(savedToken);
        loadPending(savedToken);
      });
    }
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await adminLogin(email, password);

      localStorage.setItem("adminToken", data.token);
      setToken(data.token);
      setMessage("Administrator login successful.");
      setPassword("");

      await loadPending(data.token);
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteProject(project) {
    const confirmed = window.confirm(
      `Permanently delete "${project.productName}"?\n\n` +
      "This will also delete all RFQs associated with this project. " +
      "Customer and manufacturer accounts will NOT be deleted. " +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeletingProjectId(project._id);
    setError("");
    setMessage("");

    try {
      const result = await deleteProject(project._id, token);

      setMessage(
        result.cleanupWarning
          ? `${result.message} Warning: ${result.cleanupWarning}`
          : `${result.message} Associated RFQs deleted: ${result.deletedRFQs || 0}.`
      );

      await loadPending(token);
    } catch (err) {
      setError(err.message || "Could not delete this project.");
    } finally {
      setDeletingProjectId("");
    }
  }

  async function handleViewVerificationDocument(manufacturerId, documentIndex) {
    setError("");
    setMessage("");

    try {
      const result = await getManufacturerVerificationDocument(
        manufacturerId,
        documentIndex,
        token
      );

      if (!result.url) {
        throw new Error("The server did not return a document link.");
      }

      const key = `${manufacturerId}-${documentIndex}`;
      setDocumentLinks((current) => ({
        ...current,
        [key]: result.url,
      }));
    } catch (err) {
      setError(err.message || "Could not retrieve the verification document.");
    }
  }

  async function handleCapabilityEvidenceReview(
    manufacturerId,
    documentIndex,
    decision
  ) {
    const key = `${manufacturerId}-${documentIndex}`;
    const reviewNotes = capabilityReviewNotes[key]?.trim() || "";

    if (decision === "Rejected" && !reviewNotes) {
      setError("Please enter review notes when rejecting capability evidence.");
      return;
    }

    setError("");
    setMessage("");

    try {
      setLoading(true);

      const data = await reviewManufacturerCapabilityEvidence(
        manufacturerId,
        documentIndex,
        decision,
        token,
        reviewNotes
      );

      if (data.document?.reviewStatus !== decision) {
        throw new Error(
          `Capability evidence review was not confirmed. Expected ${decision}.`
        );
      }

      setMessage(`Capability evidence ${decision.toLowerCase()} successfully.`);
      await loadPending(token);
    } catch (err) {
      setError(err.message || "Capability evidence review failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReview(id, decision, manufacturerEmail) {
    setError("");
    setMessage("");
    setActivationToken("");
    setActivationEmail("");

    const additionalDetails = {};

    if (decision === "Rejected") {
      const reason = reasons[id]?.trim();

      if (!reason) {
        setError("Please enter a rejection reason.");
        return;
      }

      additionalDetails.rejectionReason = reason;
    }

    try {
      setLoading(true);

      const data = await reviewManufacturer(
        id,
        decision,
        token,
        additionalDetails
      );

      if (data.manufacturer?.verificationStatus !== decision) {
        throw new Error(
          `Manufacturer review was not confirmed. Expected ${decision}, received ${
            data.manufacturer?.verificationStatus || "no status"
          }.`
        );
      }

      if (decision === "Verified") {
        try {
          const activation = await generateManufacturerActivationToken(
            id,
            token
          );

          setActivationToken(activation.activationToken);
          setActivationEmail(manufacturerEmail);

          setMessage(
            "Manufacturer verified. Activation token generated successfully."
          );
        } catch (activationError) {
          setMessage(
            "Manufacturer verified, but activation token generation failed: " +
              activationError.message
          );
        }
      } else {
        setMessage(data.message || "Manufacturer rejected successfully.");
      }

      await loadPending(token);
    } catch (err) {
      setError(err.message || "Manufacturer review failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateActivation(manufacturerId, manufacturerEmail) {
  setLoading(true);
  setError("");
  setMessage("");
  setActivationToken("");
  setActivationEmail("");

  try {
    const data = await generateManufacturerActivationToken(
      manufacturerId,
      token
    );

      setActivationToken(data.activationToken);
      setActivationEmail(manufacturerEmail);
      setMessage(data.message || "Activation token generated successfully.");

      await loadPending(token);
    } catch (err) {
      setError(err.message || "Could not generate activation token.");
    } finally {
      setLoading(false);
    }
  }

  async function copyActivationToken() {
    try {
      await navigator.clipboard.writeText(activationToken);
      setMessage("Activation token copied to clipboard.");
    } catch {
      setError("Could not copy token. Please select and copy it manually.");
    }
  }

  function handleLogout() {
    localStorage.removeItem("adminToken");
    setToken("");
    setManufacturers([]);
    setAwaitingActivation([]);
    setActivationToken("");
    setActivationEmail("");
    setMessage("You have logged out.");
  }

  return (
    <main
      className="admin-dashboard"
      style={{
        maxWidth: "1100px",
        margin: "auto",
        padding: "30px",
        color: "#e5e7eb",
      }}
    >
      <Link href="/dashboard" style={{ color: "#70a8ff", textDecoration: "none" }}>
        ← Back to Dashboard
      </Link>

      <div style={{ margin: "25px 0" }}>
        <p style={{ color: "#4389ff", fontSize: "12px", letterSpacing: "2px" }}>
          ADMINISTRATION
        </p>

        <h1>Admin Dashboard</h1>

        <p style={{ color: "#91a0b7" }}>
          Review manufacturer registrations and activate verified supplier
          accounts.
        </p>
      </div>

      {error && (
        <p style={{ color: "#ff8585", background: "#321c25", padding: 12 }}>
          {error}
        </p>
      )}

      {message && (
        <p style={{ color: "#65d6a5" }}>{message}</p>
      )}

      {activationToken && (
        <section style={panelStyle}>
          <h2 style={{ color: "#65d6a5" }}>
            Manufacturer Account Activation
          </h2>

          <p>
            Share this one-time token securely with:
          </p>

          <p style={{ color: "#70a8ff" }}>{activationEmail}</p>

          <input
            readOnly
            value={activationToken}
            style={{
              ...inputStyle,
              fontFamily: "monospace",
              fontSize: 12,
            }}
          />

          <button
            type="button"
            onClick={copyActivationToken}
            style={buttonStyle}
          >
            Copy Activation Token
          </button>

          <p style={{ color: "#f5bd63", marginTop: 15 }}>
            This token expires in 30 minutes and can only be used once.
          </p>

          <Link
            href="/supplier/activate"
            style={{ color: "#70a8ff" }}
          >
            Supplier activation page
          </Link>
        </section>
      )}

      {!token ? (
        <form
          onSubmit={handleLogin}
          style={{
            background: "#111d30",
            padding: 25,
            borderRadius: 10,
            maxWidth: 450,
          }}
        >
          <h2>Administrator Login</h2>

          <label style={{ display: "block", marginTop: 20 }}>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label style={{ display: "block", marginTop: 15 }}>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </label>

          <button type="submit" disabled={loading} style={buttonStyle}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      ) : (
        <>
          <section
            style={{
              background: "#111d30",
              border: "1px solid #263b59",
              borderRadius: 12,
              padding: 22,
              marginBottom: 24,
            }}
          >
            <p style={{ color: "#4389ff", fontSize: 12, letterSpacing: 1.5 }}>
              WEBSITE CONTENT
            </p>
            <h2>Website Content Management</h2>
            <p style={{ color: "#91a0b7" }}>
              Manage homepage text, navigation, calls to action and published
              website content.
            </p>
            <Link
              href="/admin/homepage"
              style={{
                display: "inline-block",
                background: "#2563eb",
                color: "#ffffff",
                padding: "11px 17px",
                borderRadius: 7,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Manage Homepage Content →
            </Link>
            <Link
              href="/admin/pages"
              style={{
                display: "inline-block",
                background: "#147d64",
                color: "#ffffff",
                padding: "11px 17px",
                borderRadius: 7,
                textDecoration: "none",
                fontWeight: 600,
                marginLeft: 10,
              }}
            >
              Manage All Website Pages →
            </Link>
            <Link
              href="/admin/blog"
              style={{
                display: "inline-block",
                background: "#2563eb",
                color: "#ffffff",
                padding: "11px 17px",
                borderRadius: 7,
                textDecoration: "none",
                fontWeight: 600,
                marginLeft: 10,
              }}
            >
              Manage Blog & Insights →
            </Link>
          </section>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 15,
              marginBottom: 20,
              flexWrap: "wrap",
            }}
          >

            <section style={panelStyle}>
              <h2>Verified Manufacturers Awaiting Activation ({awaitingActivation.length})</h2>

              {awaitingActivation.length === 0 ? (
                <p>No verified manufacturers are awaiting account activation.</p>
              ) : (
                awaitingActivation.map((manufacturer) => (
                  <div
                    key={manufacturer._id}
                    style={{
                      borderBottom: "1px solid #ddd",
                      padding: "16px 0",
                    }}
                  >
                    <h3>{manufacturer.companyName}</h3>

                    <p>
                      {manufacturer.city}, {manufacturer.country}
                    </p>

                    <p>{manufacturer.contactEmail}</p>

                    <button
                      style={buttonStyle}
                      onClick={() =>
                        handleGenerateActivation(
                          manufacturer._id,
                          manufacturer.contactEmail
                        )
                      }
                      disabled={loading}
                    >
                      Generate Activation Token
                    </button>
                  </div>
                ))
              )}
            </section>
            <h2>Pending Manufacturers ({manufacturers.length})</h2>

            <button onClick={handleLogout} style={buttonStyle}>
              Logout
            </button>
          </div>


          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 16,
              marginBottom: 25,
            }}
          >
            {[
              { label: "Total Projects", value: projects.length },
              { label: "Verified Manufacturers", value: verifiedManufacturers.length },
              { label: "Pending Approvals", value: manufacturers.length },
              { label: "Awaiting Activation", value: awaitingActivation.length },
              { label: "Total RFQs", value: rfqs.length },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  background: "#111d30",
                  border: "1px solid #263750",
                  borderRadius: 10,
                  padding: 20,
                }}
              >
                <p style={{ color: "#91a0b7", margin: 0 }}>
                  {item.label}
                </p>
                <h2 style={{ fontSize: 28, margin: "12px 0 0" }}>
                  {item.value}
                </h2>
              </div>
            ))}
          </section>


          <section style={{ ...panelStyle, marginTop: 10 }}>
            <h2 style={{ marginTop: 0 }}>
              Project Management ({projects.length})
            </h2>
            <p style={{ color: "#aab8ca" }}>
              Review customer projects and remove unwanted or test projects.
              Deleting a project also removes its associated RFQs, but does not
              delete customer or manufacturer accounts.
            </p>

            {projects.length === 0 ? (
              <p style={{ color: "#aab8ca" }}>
                No projects are currently registered.
              </p>
            ) : (
              projects.map((project) => (
                <article
                  key={project._id}
                  style={{
                    background: "#0c1728",
                    border: "1px solid #34445c",
                    borderRadius: 8,
                    padding: 16,
                    marginTop: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 14,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3 style={{ margin: "0 0 8px" }}>
                        {project.productName || "Unnamed project"}
                      </h3>
                      <p style={{ color: "#aab8ca", margin: "5px 0" }}>
                        Category: {project.productCategory || "Not specified"}
                      </p>
                      <p style={{ color: "#aab8ca", margin: "5px 0" }}>
                        Status: {project.status || "Not specified"}
                      </p>
                      <p style={{ color: "#aab8ca", margin: "5px 0" }}>
                        Created: {project.createdAt
                          ? new Date(project.createdAt).toLocaleDateString()
                          : "Date unavailable"}
                      </p>
                      <p style={{ color: "#71839d", fontSize: 12, margin: "5px 0" }}>
                        Project ID: {project._id}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project)}
                      disabled={loading || Boolean(deletingProjectId)}
                      style={{
                        ...buttonStyle,
                        background: "#a83240",
                        opacity: deletingProjectId === project._id ? 0.7 : 1,
                        cursor: loading || deletingProjectId ? "not-allowed" : "pointer",
                      }}
                    >
                      {deletingProjectId === project._id
                        ? "Deleting..."
                        : "Delete Project"}
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>

          {loading && <p>Loading manufacturers...</p>}

          {!loading && manufacturers.length === 0 && (
            <div style={panelStyle}>
              No manufacturers are awaiting verification.
            </div>
          )}

          {manufacturers.map((manufacturer) => (
            <article key={manufacturer._id} style={panelStyle}>
              <h3>{manufacturer.companyName}</h3>

              <p style={{ color: "#aab8ca" }}>
                {manufacturer.city}, {manufacturer.country}
              </p>

              <p>Email: {manufacturer.contactEmail}</p>

              <p>
                MOQ:{" "}
                {manufacturer.minimumOrderQuantity ?? "Not specified"}
              </p>

              <p>
                Processes:{" "}
                {(manufacturer.manufacturingProcesses || []).join(", ")}
              </p>

              <p>
                Materials: {(manufacturer.materials || []).join(", ")}
              </p>

              <section
                style={{
                  marginTop: 14,
                  padding: 14,
                  border: "1px solid #34445c",
                  borderRadius: 8,
                  background: "#0c1728",
                }}
              >
                <h4 style={{ margin: "0 0 10px" }}>
                  Additional Capability Claims (Self-reported)
                </h4>
                <p>Material Grades: {(manufacturer.materialGrades || []).join(", ") || "Not specified"}</p>
                <p>Application Experience: {(manufacturer.applicationExperience || []).join(", ") || "Not specified"}</p>
                <p>Packaging Capabilities: {(manufacturer.packagingCapabilities || []).join(", ") || "Not specified"}</p>
                <p>Markets Served: {(manufacturer.supportedMarkets || []).join(", ") || "Not specified"}</p>
              </section>

              <p style={{ color: "#f5bd63" }}>
                Status: {manufacturer.verificationStatus}
              </p>

              <section
                style={{
                  marginTop: 18,
                  padding: 14,
                  border: "1px solid #34445c",
                  borderRadius: 8,
                }}
              >
                <h4 style={{ margin: "0 0 10px" }}>Verification Evidence</h4>

                {(manufacturer.verificationDocuments || []).length === 0 ? (
                  <p style={{ color: "#aab8ca", margin: 0 }}>
                    No supporting documents were uploaded for this application.
                  </p>
                ) : (
                  (manufacturer.verificationDocuments || []).map((document, index) => {
                    const key = `${manufacturer._id}-${index}`;
                    const documentUrl = documentLinks[key];

                    return (
                      <div
                        key={`${document.publicId || document.originalFilename}-${index}`}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                          flexWrap: "wrap",
                          padding: "9px 0",
                          borderBottom: "1px solid #263750",
                        }}
                      >
                        <div>
                          <p style={{ margin: 0, fontWeight: 600 }}>
                            {document.documentType || "Supporting document"}
                          </p>
                          <p style={{ color: "#aab8ca", margin: "4px 0 0" }}>
                            {document.originalFilename || "Uploaded file"}
                            {document.uploadedAt
                              ? ` · ${new Date(document.uploadedAt).toLocaleDateString()}`
                              : ""}
                          </p>

                          {document.documentType === "Manufacturing Capability Evidence" && (
                            <div style={{ marginTop: 10 }}>
                              <p style={{ margin: "4px 0", color: "#cbd5e1" }}>
                                Capability: {document.capabilityType || "Not specified"}
                              </p>
                              <p style={{ margin: "4px 0", color: "#cbd5e1" }}>
                                Claim: {document.capabilityValue || "Not specified"}
                              </p>
                              <p style={{ margin: "4px 0", color: "#cbd5e1" }}>
                                Review status:{" "}
                                <strong>{document.reviewStatus || "Pending"}</strong>
                              </p>

                              {document.reviewedBy && (
                                <p style={{ margin: "4px 0", color: "#91a0b7", fontSize: 12 }}>
                                  Reviewed by {document.reviewedBy}
                                  {document.reviewedAt
                                    ? ` on ${new Date(document.reviewedAt).toLocaleDateString()}`
                                    : ""}
                                </p>
                              )}

                              {document.reviewNotes && (
                                <p style={{ margin: "4px 0", color: "#f5bd63" }}>
                                  Review notes: {document.reviewNotes}
                                </p>
                              )}

                              {(document.reviewStatus || "Pending") === "Pending" &&
                                document.capabilityType &&
                                document.capabilityValue && (
                                  <div style={{ marginTop: 10, maxWidth: 420 }}>
                                    <textarea
                                      value={capabilityReviewNotes[key] || ""}
                                      onChange={(e) =>
                                        setCapabilityReviewNotes((current) => ({
                                          ...current,
                                          [key]: e.target.value,
                                        }))
                                      }
                                      placeholder="Review notes (required when rejecting)"
                                      rows={2}
                                      style={{
                                        ...inputStyle,
                                        width: "100%",
                                        resize: "vertical",
                                      }}
                                    />

                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCapabilityEvidenceReview(
                                            manufacturer._id,
                                            index,
                                            "Verified"
                                          )
                                        }
                                        disabled={loading}
                                        style={buttonStyle}
                                      >
                                        Verify capability
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCapabilityEvidenceReview(
                                            manufacturer._id,
                                            index,
                                            "Rejected"
                                          )
                                        }
                                        disabled={loading}
                                        style={{
                                          ...buttonStyle,
                                          background: "#7f2935",
                                        }}
                                      >
                                        Reject capability
                                      </button>
                                    </div>
                                  </div>
                                )}
                            </div>
                          )}
                        </div>

                        {documentUrl ? (
                          <a
                            href={documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#80b7ff", textDecoration: "underline" }}
                          >
                            Open document
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleViewVerificationDocument(manufacturer._id, index)
                            }
                            disabled={loading}
                            style={buttonStyle}
                          >
                            Generate secure link
                          </button>
                        )}
                      </div>
                    );
                  })
                )}

                <p style={{ color: "#91a0b7", fontSize: 12, marginBottom: 0 }}>
                  Secure document links expire after one hour.
                </p>
              </section>

              <label style={{ display: "block", marginTop: 15 }}>
                Rejection reason (required only when rejecting)
                <input
                  value={reasons[manufacturer._id] || ""}
                  onChange={(e) =>
                    setReasons({
                      ...reasons,
                      [manufacturer._id]: e.target.value,
                    })
                  }
                  placeholder="Enter reason if rejecting"
                  style={inputStyle}
                />
              </label>

              <div
                style={{
                  display: "flex",
                  gap: 12,
                  marginTop: 15,
                  flexWrap: "wrap",
                }}
              >
                <button
                  onClick={() =>
                    handleReview(
                      manufacturer._id,
                      "Verified",
                      manufacturer.contactEmail
                    )
                  }
                  disabled={loading}
                  style={buttonStyle}
                >
                  Approve & Generate Activation
                </button>

                <button
                  onClick={() =>
                    handleReview(
                      manufacturer._id,
                      "Rejected",
                      manufacturer.contactEmail
                    )
                  }
                  disabled={loading}
                  style={{
                    ...buttonStyle,
                    background: "#8b3038",
                  }}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}


          {/* Verified Manufacturer Access Management */}
          <section style={{ marginTop: 35 }}>
            <h2>Verified Manufacturers — Access Management</h2>
            <p style={{ color: "#91a0b7" }}>
              Review active and verified suppliers. Rejecting a supplier
              revokes access to its manufacturer account.
            </p>

            {verifiedManufacturers.length === 0 ? (
              <div style={panelStyle}>
                No verified manufacturers are currently registered.
              </div>
            ) : (
              verifiedManufacturers.map((manufacturer) => (
                <article key={manufacturer._id} style={panelStyle}>
                  <h3>{manufacturer.companyName}</h3>

                  <p style={{ color: "#aab8ca" }}>
                    {manufacturer.city}, {manufacturer.country}
                  </p>

                  <p>Email: {manufacturer.contactEmail}</p>

                  <p>
                    MOQ:{" "}
                    {manufacturer.minimumOrderQuantity ?? "Not specified"}
                  </p>

                  <p>
                    Processes:{" "}
                    {(manufacturer.manufacturingProcesses || []).join(", ")}
                  </p>

                  <p>
                    Materials: {(manufacturer.materials || []).join(", ")}
                  </p>

                  <section
                    style={{
                      marginTop: 14,
                      padding: 14,
                      border: "1px solid #34445c",
                      borderRadius: 8,
                      background: "#0c1728",
                    }}
                  >
                    <h4 style={{ margin: "0 0 10px" }}>
                      Additional Capability Claims (Self-reported)
                    </h4>
                    <p>Material Grades: {(manufacturer.materialGrades || []).join(", ") || "Not specified"}</p>
                    <p>Application Experience: {(manufacturer.applicationExperience || []).join(", ") || "Not specified"}</p>
                    <p>Packaging Capabilities: {(manufacturer.packagingCapabilities || []).join(", ") || "Not specified"}</p>
                    <p>Markets Served: {(manufacturer.supportedMarkets || []).join(", ") || "Not specified"}</p>
                  </section>

                  <p style={{ color: "#65d6a5" }}>
                    Status: {manufacturer.verificationStatus}
                  </p>

                  <label style={{ display: "block", marginTop: 15 }}>
                    Rejection reason (required)
                    <input
                      value={reasons[manufacturer._id] || ""}
                      onChange={(e) =>
                        setReasons({
                          ...reasons,
                          [manufacturer._id]: e.target.value,
                        })
                      }
                      placeholder="Enter reason for revoking approval"
                      style={inputStyle}
                    />
                  </label>

                  <button
                    onClick={() =>
                      handleReview(
                        manufacturer._id,
                        "Rejected",
                        manufacturer.contactEmail
                      )
                    }
                    disabled={loading}
                    style={{
                      ...buttonStyle,
                      background: "#8b3038",
                      marginTop: 15,
                    }}
                  >
                    Reject Manufacturer & Revoke Access
                  </button>
                </article>
              ))
            )}
          </section>

          {/* RFQ Management Overview */}
          <section style={{ marginTop: 35 }}>
            <h2 style={{ marginBottom: 18 }}>RFQ Management</h2>

            {rfqs.length === 0 ? (
              <div style={panelStyle}>
                No RFQs have been created yet.
              </div>
            ) : (
              rfqs.map((rfq) => {
                const quotations = rfq.quotations || [];
                const submitted = quotations.filter(
                  (q) => q.status === "Submitted"
                ).length;
                const pending = quotations.filter(
                  (q) => q.status === "Pending"
                ).length;
                const declined = quotations.filter(
                  (q) => q.status === "Declined"
                ).length;

                return (
                  <article key={rfq._id} style={panelStyle}>
                    <h3>{rfq.title}</h3>

                    <p style={{ color: "#aab8ca" }}>
                      Project: {rfq.project?.productName || "Project unavailable"}
                    </p>

                    <p>
                      Quantity: {Number(rfq.quantity || 0).toLocaleString()}
                    </p>

                    <p>Material: {rfq.material || "Not specified"}</p>
                    <p>Process: {rfq.process || "Not specified"}</p>

                    <p>
                      Status: <strong>{rfq.status}</strong>
                    </p>

                    <div
                      style={{
                        display: "flex",
                        gap: 18,
                        flexWrap: "wrap",
                        marginTop: 12,
                      }}
                    >
                      <span>Submitted: {submitted}</span>
                      <span>Pending: {pending}</span>
                      <span>Declined: {declined}</span>
                    </div>

                    <p>
                      Selected manufacturer:{" "}
                      {rfq.selectedManufacturer?.companyName || "Not awarded"}
                    </p>

                    <p style={{ color: "#91a0b7", fontSize: 13 }}>
                      Created:{" "}
                      {rfq.createdAt
                        ? new Date(rfq.createdAt).toLocaleDateString()
                        : "Date unavailable"}
                    </p>
                  </article>
                );
              })
            )}
          </section>

        </>
      )}

      <style jsx global>{`
        .admin-dashboard {
          width: min(100% - 32px, 1240px) !important;
          max-width: 1240px !important;
          padding: 34px 0 !important;
          color: #e7edf7 !important;
        }

        .admin-dashboard,
        .admin-dashboard * {
          box-sizing: border-box;
        }

        .admin-dashboard > a {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #8dbbff !important;
          font-size: 13px;
          font-weight: 600;
          transition: color 0.2s ease;
        }

        .admin-dashboard > a:hover {
          color: #c2dcff !important;
        }

        .admin-dashboard > div:first-of-type {
          margin: 28px 0 !important;
          padding: 28px 30px;
          border: 1px solid #263b59;
          border-radius: 16px;
          background:
            radial-gradient(ellipse at top right, rgba(37, 99, 235, 0.16), transparent 55%),
            linear-gradient(135deg, #14243a, #101b2c);
        }

        .admin-dashboard > div:first-of-type h1 {
          margin: 8px 0 10px;
          color: #f4f7fc;
          font-size: clamp(27px, 4vw, 36px);
          font-weight: 750;
          letter-spacing: -1.1px;
        }

        .admin-dashboard > div:first-of-type p:last-child {
          max-width: 650px;
          line-height: 1.7;
          font-size: 13px;
        }

        .admin-dashboard > p {
          padding: 12px 15px;
          border-radius: 9px;
          line-height: 1.5;
          font-size: 13px;
        }

        .admin-dashboard > form {
          width: 100%;
          max-width: 440px !important;
          padding: 30px !important;
          border: 1px solid #293e5d;
          border-radius: 15px !important;
          background: linear-gradient(145deg, #142238, #101b2d) !important;
          box-shadow: 0 18px 45px rgba(0, 0, 0, 0.2);
        }

        .admin-dashboard h2 {
          color: #edf3fc;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.35px;
          line-height: 1.4;
        }

        .admin-dashboard h3 {
          color: #edf3fc;
          font-size: 16px;
          font-weight: 700;
          line-height: 1.5;
        }

        .admin-dashboard h4 {
          color: #dce8f8;
          font-size: 13px;
          font-weight: 700;
        }

        .admin-dashboard p {
          line-height: 1.65;
          overflow-wrap: anywhere;
          font-size: 13px;
        }

        .admin-dashboard input,
        .admin-dashboard textarea {
          width: 100%;
          min-height: 43px;
          padding: 11px 13px !important;
          border: 1px solid #344966 !important;
          border-radius: 8px !important;
          background: #0b1728 !important;
          color: #edf4ff !important;
          font-size: 13px;
          outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .admin-dashboard textarea {
          min-height: 75px;
        }

        .admin-dashboard input:focus,
        .admin-dashboard textarea:focus {
          border-color: #5795ed !important;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.14);
        }

        .admin-dashboard button {
          min-height: 39px;
          padding: 10px 15px !important;
          border: 1px solid transparent !important;
          border-radius: 8px !important;
          background: linear-gradient(135deg, #3478e5, #2563c9) !important;
          color: white !important;
          font-size: 12px;
          font-weight: 650;
          transition: transform 0.18s ease, filter 0.18s ease, opacity 0.18s ease;
        }

        .admin-dashboard button:hover:not(:disabled) {
          filter: brightness(1.12);
          transform: translateY(-1px);
        }

        .admin-dashboard button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .admin-dashboard > section,
        .admin-dashboard > article {
          min-width: 0;
        }

        .admin-dashboard > section {
          padding: 22px;
          border: 1px solid #263a56;
          border-radius: 14px;
          background: #111e31;
        }

        .admin-dashboard > section > h2 {
          margin-top: 0;
        }

        .admin-dashboard > section > div {
          min-width: 0;
        }

        .admin-dashboard > article {
          margin: 16px 0;
          padding: 24px;
          border: 1px solid #2a3e5a;
          border-radius: 14px;
          background: linear-gradient(145deg, #142238, #101b2d);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.13);
        }

        .admin-dashboard > article > h3 {
          margin: 0 0 7px;
          font-size: 18px;
        }

        .admin-dashboard > article > p {
          margin: 7px 0;
          color: #b4c2d5;
        }

        .admin-dashboard > article > section {
          border-color: #2b415f !important;
          border-radius: 10px !important;
          background: #0c192b !important;
        }

        .admin-dashboard > article > section p {
          margin: 7px 0;
          color: #b8c7da;
        }

        .admin-dashboard > article > section strong {
          color: #e4efff;
        }

        .admin-dashboard > article > label {
          display: block;
          max-width: 600px;
          color: #c6d3e5;
          font-size: 12px;
          line-height: 1.7;
        }

        .admin-dashboard > article > div {
          align-items: center;
        }

        .admin-dashboard > section > article {
          margin-top: 15px;
          padding: 20px;
          border: 1px solid #2b405d;
          border-radius: 11px;
          background: #0d192b;
        }

        .admin-dashboard > section > article h3 {
          margin-top: 0;
        }

        .admin-dashboard > section > article p {
          color: #b4c2d5;
        }

        .admin-dashboard > section > article > section {
          border-color: #2b415f !important;
          border-radius: 9px !important;
          background: #111f33 !important;
        }

        .admin-dashboard > section > article > label {
          display: block;
          max-width: 600px;
          color: #c6d3e5;
          font-size: 12px;
        }

        .admin-dashboard a:not(:first-child) {
          color: #8dbbff;
        }

        @media (max-width: 700px) {
          .admin-dashboard {
            width: min(100% - 24px, 1240px) !important;
            padding: 20px 0 !important;
          }

          .admin-dashboard > div:first-of-type {
            padding: 21px 18px;
            margin: 20px 0 !important;
          }

          .admin-dashboard > form {
            padding: 21px !important;
          }

          .admin-dashboard > section,
          .admin-dashboard > article {
            padding: 17px;
          }

          .admin-dashboard > section > article {
            padding: 15px;
          }

          .admin-dashboard button {
            max-width: 100%;
            white-space: normal;
          }
        }

        @media (max-width: 420px) {
          .admin-dashboard h2 {
            font-size: 17px;
          }

          .admin-dashboard > article > div {
            align-items: stretch;
          }

          .admin-dashboard > article button,
          .admin-dashboard > section button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-dashboard *,
          .admin-dashboard *::before,
          .admin-dashboard *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>

    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: 8,
  padding: 12,
  borderRadius: 6,
  border: "1px solid #344966",
  background: "#0d1627",
  color: "#ffffff",
};

const buttonStyle = {
  padding: "11px 18px",
  border: "none",
  borderRadius: 6,
  background: "#2563eb",
  color: "#ffffff",
  cursor: "pointer",
};

const panelStyle = {
  background: "#111d30",
  border: "1px solid #263750",
  borderRadius: 10,
  padding: 22,
  marginBottom: 18,
};
