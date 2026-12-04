
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getMyProjects,
  createCustomerProject,
  updateCustomerProject,
  deleteCustomerProject,
  getCustomerCadDownloadLink,
} from "@/lib/api";

import styles from "./projects.module.css";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PRODUCT_CATEGORIES = [
  "Smart Devices",
  "Consumer Electronics",
  "Bottles & Drinkware",
  "Plastic Products",
  "Industrial Components",
  "Automotive Products",
  "Laboratory Equipment",
  "Other",
];


const emptyForm = {
  productName: "",
  productCategories: [],
  description: "",
  intendedUse: "",
  targetMarket: "",
  quantity: "",
  material: "",
  materialGrade: "",
  process: "",
  packagingRequirements: "",
  preferredRegion: "",
  preferredCountry: "",
  deliveryLocation: "",
  requiredDeliveryDate: "",
};

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [cadFile, setCadFile] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadProjects = useCallback(async () => {
  const token = localStorage.getItem("customerToken");

  if (!token) {
    setLoading(false);
    router.push("/login");
    return;
  }

  try {
    setLoading(true);
    setError("");

    const result = await getMyProjects(token);
    setProjects(result.projects || []);
  } catch (err) {
    setError(err.message || "Could not load projects.");
  } finally {
    setLoading(false);
  }
}, [router]);

  function openCreateForm() {
    setForm(emptyForm);
    setCadFile(null);
    setEditingId(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(project) {
    setForm({
      productName: project.productName || "",
      productCategories: Array.isArray(project.productCategories) &&
        project.productCategories.length
          ? project.productCategories
          : project.productCategory
            ? [project.productCategory]
            : [],
      description: project.description || "",
      intendedUse: project.intendedUse || "",
      targetMarket: project.targetMarket || "",
      quantity: project.quantity || "",
      material: project.material || "",
      materialGrade: project.materialGrade || "",
      process: project.process || "",
      packagingRequirements: project.packagingRequirements || "",
      preferredRegion: project.preferredRegion || "",
      preferredCountry: project.preferredCountry || "",
      deliveryLocation: project.deliveryLocation || "",
      requiredDeliveryDate: project.requiredDeliveryDate
        ? new Date(project.requiredDeliveryDate).toISOString().slice(0, 10)
        : "",
    });
    setCadFile(null);
    setEditingId(project._id);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setCadFile(null);
    setForm(emptyForm);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }


  function toggleCategory(category) {
    setForm((current) => ({
      ...current,
      productCategories: current.productCategories.includes(category)
        ? current.productCategories.filter((item) => item !== category)
        : [...current.productCategories, category],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.productCategories.length) {
      setError("Please select at least one product category.");
      return;
    }

    if (!form.productName.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!editingId && !cadFile) {
      setError("Please upload a CAD file.");
      return;
    }

    const data = new FormData();

    data.append("productName", form.productName.trim());
    data.append("productCategories", JSON.stringify(form.productCategories));
    data.append("description", form.description.trim());
    data.append("intendedUse", form.intendedUse.trim());
    data.append("targetMarket", form.targetMarket.trim());
    data.append("quantity", form.quantity);
    data.append("material", form.material.trim());
    data.append("materialGrade", form.materialGrade.trim());
    data.append("process", form.process.trim());
    data.append("packagingRequirements", form.packagingRequirements.trim());
    data.append("preferredRegion", form.preferredRegion);
    data.append("preferredCountry", form.preferredCountry.trim());
    data.append("deliveryLocation", form.deliveryLocation.trim());
    data.append("requiredDeliveryDate", form.requiredDeliveryDate);

    if (cadFile) {
      data.append("cadFile", cadFile);
    }

    try {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      setSaving(true);

      if (editingId) {
        await updateCustomerProject(editingId, data, token);
        closeForm();
        setSuccess("Project updated. Please review and reconfirm its specifications before matching.");
        await loadProjects();
      } else {
        const result = await createCustomerProject(data, token);
        closeForm();
        router.push(`/projects/${result.project._id}/review`);
        return;
      }
    } catch (err) {
      setError(err.message || "Could not save project.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(project) {
    try {
      setError("");
      setDownloadingId(project._id);

      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      const result = await getCustomerCadDownloadLink(
        project._id,
        token
      );

      if (!result.url) {
        throw new Error("Could not generate the CAD download link.");
      }

      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err.message || "Unable to download CAD file.");
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Delete "${project.productName}"? This will permanently remove the project and its CAD file. Projects linked to RFQs cannot be deleted.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      setDeletingId(project._id);

      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      const result = await deleteCustomerProject(project._id, token);

      setSuccess(result.message || "Project deleted successfully.");
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to delete this project.");
    } finally {
      setDeletingId(null);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadProjects]);


return (
  <main className={styles.page}>
    <div className={styles.pageHeader}>
      <Link href="/dashboard" className={styles.backLink}>
        ← Back to Dashboard
      </Link>
    </div>

    <div className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>WORKSPACE</p>
        <h1>My Projects</h1>
        <p className={styles.description}>
          Create and manage product sourcing projects and their CAD files.
        </p>
      </div>

      <button
        className={styles.primaryButton}
        onClick={() => router.push("/projects/new")}
      >
        + Create New Project
      </button>
    </div>

    <div className={styles.summary}>
      <div className={styles.summaryCard}>
        <span>Total projects</span>
        <strong>{projects.length}</strong>
      </div>

      <div className={styles.summaryCard}>
        <span>Draft projects</span>
        <strong>
          {projects.filter((project) => project.status === "Draft").length}
        </strong>
      </div>

      <div className={styles.summaryCard}>
        <span>Projects with files</span>
        <strong>
          {projects.filter((project) => project.cadFile?.originalName).length}
        </strong>
      </div>
    </div>

    {error && <div className={styles.error}>{error}</div>}
    {success && <div className={styles.success}>{success}</div>}

    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <div>
          <h2>All Projects</h2>
          <p>Projects retrieved from your GMM database.</p>
        </div>

        <button className={styles.refreshButton} onClick={loadProjects}>
          Refresh
        </button>
      </div>

      {loading ? (
        <p className={styles.message}>Loading your projects...</p>
      ) : projects.length === 0 ? (
        <div className={styles.empty}>
          <h3>No projects yet</h3>
          <p>Create your first project to begin manufacturer matching.</p>
          <button className={styles.primaryButton} onClick={openCreateForm}>
            Create a project
          </button>
        </div>
      ) : (
        <div className={styles.projectGrid}>
          {projects.map((project) => {
            const categories =
              Array.isArray(project.productCategories) &&
              project.productCategories.length
                ? project.productCategories
                : project.productCategory
                  ? [project.productCategory]
                  : [];

            const specificationConfirmed =
              project.specificationStatus === "Confirmed";

            return (
              <article className={styles.projectCard} key={project._id}>
                <div className={styles.cardTop}>
                  <div className={styles.cardIdentity}>
                    <span className={styles.projectIcon}>G</span>
                    <div>
                      <p className={styles.cardEyebrow}>SOURCING PROJECT</p>
                      <h3>{project.productName || "Untitled project"}</h3>
                    </div>
                  </div>

                  <span className={styles.status}>
                    {project.status || "Draft"}
                  </span>
                </div>

                <p className={styles.cardDescription}>
                  {project.description || "No product description provided yet."}
                </p>

                {categories.length > 0 && (
                  <div className={styles.categoryList}>
                    {categories.map((category) => (
                      <span className={styles.categoryTag} key={category}>
                        {category}
                      </span>
                    ))}
                  </div>
                )}

                <div className={styles.specificationRow}>
                  <div>
                    <span className={styles.detailLabel}>
                      SPECIFICATION REVIEW
                    </span>
                    <strong
                      className={
                        specificationConfirmed
                          ? styles.confirmedText
                          : styles.pendingText
                      }
                    >
                      {project.specificationStatus || "Not confirmed"}
                    </strong>
                  </div>

                  <span
                    className={
                      specificationConfirmed
                        ? styles.confirmedBadge
                        : styles.pendingBadge
                    }
                  >
                    {specificationConfirmed ? "Confirmed" : "Action required"}
                  </span>
                </div>

                <div className={styles.detailsGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>MATERIAL</span>
                    <strong>{project.material || "Not specified"}</strong>
                  </div>

                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>PROCESS</span>
                    <strong>{project.process || "Not specified"}</strong>
                  </div>

                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>ORDER QUANTITY</span>
                    <strong>
                      {Number(project.quantity || 0).toLocaleString()}
                    </strong>
                  </div>

                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>PREFERRED REGION</span>
                    <strong>
                      {project.preferredCountry ||
                        project.preferredRegion ||
                        "No preference"}
                    </strong>
                  </div>
                </div>

                <div className={styles.fileRow}>
                  <div className={styles.fileIdentity}>
                    <span className={styles.fileIcon}>PDF</span>
                    <div>
                      <span className={styles.detailLabel}>
                        CAD / SPECIFICATION FILE
                      </span>
                      <strong>
                        {project.cadFile?.originalName || "No file uploaded"}
                      </strong>
                    </div>
                  </div>

                  <span
                    className={
                      project.cadFile?.publicId
                        ? styles.fileAvailable
                        : styles.fileMissing
                    }
                  >
                    {project.cadFile?.publicId ? "Available" : "Missing"}
                  </span>
                </div>

                <div className={styles.cardActions}>
                  <Link
                    href={`/projects/${project._id}/review`}
                    className={styles.reviewButton}
                  >
                    {specificationConfirmed
                      ? "Review specifications"
                      : "Review & confirm"}
                    <span aria-hidden="true">→</span>
                  </Link>

                  {specificationConfirmed &&
                    project.status === "Ready for Matching" && (
                      <Link
                        href={`/projects/${project._id}/matching`}
                        className={styles.matchingButton}
                      >
                        View Matching Overview
                        <span aria-hidden="true">→</span>
                      </Link>
                    )}

                  <div className={styles.secondaryActions}>
                    <button
                      type="button"
                      className={styles.actionButton}
                      onClick={() => openEditForm(project)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className={styles.deleteButton}
                      onClick={() => handleDelete(project)}
                      disabled={deletingId === project._id}
                    >
                      {deletingId === project._id ? "Deleting..." : "Delete"}
                    </button>

                    {project.cadFile?.publicId && (
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={() => handleDownload(project)}
                        disabled={downloadingId === project._id}
                      >
                        {downloadingId === project._id
                          ? "Opening..."
                          : "Download"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>

    {showForm && (
      <div className={styles.modalBackdrop}>
        <section
          className={styles.modal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-form-title"
        >
          <div className={styles.modalHeading}>
            <div>
              <p className={styles.eyebrow}>
                {editingId ? "UPDATE PROJECT" : "NEW SOURCING PROJECT"}
              </p>

              <h2 id="project-form-title">
                {editingId ? "Edit Project" : "Create Project"}
              </h2>
            </div>

            <button
              className={styles.closeButton}
              onClick={closeForm}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <label>
              Product name *
              <input
                name="productName"
                value={form.productName}
                onChange={handleChange}
                placeholder="e.g. Smart Water Bottle"
                required
              />
            </label>

            <fieldset style={{
              border: "1px solid var(--border, #334155)",
              borderRadius: "9px",
              padding: "15px",
              display: "grid",
              gap: "12px",
            }}>
              <legend>Product categories * (select all that apply)</legend>
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "12px",
              }}>
                {PRODUCT_CATEGORIES.map((category) => (
                  <label key={category} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    cursor: "pointer",
                  }}>
                    <input
                      type="checkbox"
                      checked={form.productCategories.includes(category)}
                      onChange={() => toggleCategory(category)}
                    />
                    {category}
                  </label>
                ))}
              </div>
            </fieldset>

            <label>
              Product description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the product and its requirements"
                rows={3}
              />
            </label>

            <label>
              Intended Product Use
              <textarea
                name="intendedUse"
                value={form.intendedUse}
                onChange={handleChange}
                placeholder="What will the product be used for? Who will use it?"
                rows={3}
                maxLength={1000}
              />
              <small>
                Describe the application and operating environment, if known.
              </small>
            </label>

            <label>
              Target Market
              <input
                name="targetMarket"
                value={form.targetMarket}
                onChange={handleChange}
                placeholder="e.g. Retail consumers in Kenya, industrial buyers in Europe"
                maxLength={1000}
              />
            </label>

            <div className={styles.formRow}>
              <label>
                Order quantity *
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder="e.g. 1000"
                  required
                />
              </label>

              <label>
                Material *
                <input
                  name="material"
                  value={form.material}
                  onChange={handleChange}
                  placeholder="e.g. ABS Plastic"
                />
              </label>
            </div>

            <label>
              Material Grade / Specification
              <input
                name="materialGrade"
                value={form.materialGrade}
                onChange={handleChange}
                placeholder="e.g. Food-grade PP, ABS grade, 304 stainless steel"
                maxLength={1000}
              />
              <small>
                Enter the exact grade where known. Leave blank if not specified.
              </small>
            </label>

            <label>
              Manufacturing Process
              <select
                name="process"
                value={form.process}
                onChange={handleChange}
              >
                <option value="">Select a process</option>
                <option value="Injection Molding">Injection Molding</option>
                <option value="CNC Machining">CNC Machining</option>
                <option value="Sheet Metal Fabrication">Sheet Metal Fabrication</option>
                <option value="3D Printing">3D Printing</option>
                <option value="Die Casting">Die Casting</option>
                <option value="Not Sure">Not Sure</option>
              </select>
            </label>

            <label>
              Packaging Requirements
              <textarea
                name="packagingRequirements"
                value={form.packagingRequirements}
                onChange={handleChange}
                placeholder="e.g. Individual retail boxes, bulk cartons, protective inserts"
                rows={3}
                maxLength={1000}
              />
            </label>

            <label>
              Preferred Manufacturing Region (Optional)
              <select
                name="preferredRegion"
                value={form.preferredRegion}
                onChange={handleChange}
              >
                <option value="">Any region</option>
                <option value="Asia">Asia</option>
                <option value="Europe">Europe</option>
              </select>
            </label>

            <label>
              Preferred Manufacturing Country (Optional)
              <input
                name="preferredCountry"
                value={form.preferredCountry}
                onChange={handleChange}
                placeholder="e.g. Germany, China, Kenya"
                maxLength={100}
              />
              <small>
                Leave blank to consider manufacturers across the selected region.
                A country preference takes priority over a region preference.
              </small>
            </label>

            <label>
              Finished-Goods Delivery Location
              <input
                name="deliveryLocation"
                value={form.deliveryLocation}
                onChange={handleChange}
                placeholder="e.g. Nairobi, Kenya or Hamburg, Germany"
                maxLength={1000}
              />
              <small>
                Where should the completed goods be delivered? This is different
                from the preferred supplier country.
              </small>
            </label>

            <label>
              Required Delivery Date
              <input
                type="date"
                name="requiredDeliveryDate"
                value={form.requiredDeliveryDate}
                onChange={handleChange}
              />
              <small>
                Leave blank if your delivery date has not been decided.
              </small>
            </label>

            <label>
              CAD / specification file {editingId ? "(optional)" : "*"}
              <input
                type="file"
                accept=".step,.stp,.iges,.igs,.pdf"
                onChange={(event) =>
                  setCadFile(event.target.files?.[0] || null)
                }
                required={!editingId}
              />

              <small>
                Accepted formats: STEP, STP, IGES, IGS and PDF. Maximum
                file size: 25 MB.
              </small>

              {cadFile && (
                <small>Selected file: {cadFile.name}</small>
              )}
            </label>

            {error && <div className={styles.error}>{error}</div>}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Project"}
              </button>
            </div>
          </form>
        </section>
      </div>
    )}
   </main>
);
}
