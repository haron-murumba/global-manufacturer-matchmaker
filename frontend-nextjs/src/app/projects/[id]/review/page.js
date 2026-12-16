"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ProductGeometryPreview from "@/app/components/ProductGeometryPreview";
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

import {
  getMyProjects,
  updateCustomerProject,
  confirmCustomerSpecifications,
} from "@/lib/api";

const initialForm = {
  productName: "",
  productCategories: [],
  description: "",
  intendedUse: "",
  quantity: "",
  material: "",
  materialGrade: "",
  process: "",
  packagingRequirements: "",
  targetMarket: "",
  deliveryLocation: "",
  requiredDeliveryDate: "",
  length: "",
  width: "",
  height: "",
  unit: "mm",
  tolerances: "",
  surfaceFinish: "",
  standards: "",
  certifications: "",
  additionalRequirements: "",
};

const fieldStyle = {
  width: "100%",
  boxSizing: "border-box",
  marginTop: "8px",
  padding: "10px 12px",
  color: "#e5e7eb",
  background: "#0b1220",
  border: "1px solid #334155",
  borderRadius: "8px",
  fontSize: "14px",
};

const labelStyle = {
  display: "block",
  color: "#cbd5e1",
  fontSize: "13px",
  fontWeight: 600,
};

const sectionStyle = {
  padding: "18px",
  background: "#151d2b",
  border: "1px solid #29364a",
  borderRadius: "12px",
  display: "grid",
  gap: "18px",
};

export default function SpecificationReviewPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id;

  const [form, setForm] = useState(initialForm);
  const [dimensions, setDimensions] = useState({
    shape: "",
    unit: "mm",
    length: "",
    width: "",
    height: "",
    measurements: {
      diameter: "",
      innerDiameter: "",
      outerDiameter: "",
      radius: "",
      thickness: "",
      depth: "",
      angle: "",
      sections: [],
      customMeasurements: [],
    },
    components: [],
  });
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProject() {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const result = await getMyProjects(token);
        const record = (result.projects || []).find(
          (item) => item._id === projectId
        );

        if (!record) {
          router.replace("/projects");
          return;
        }

        if (!active) return;

        const dimensions = record.dimensions || {};
        const requirements = record.technicalRequirements || {};

        setProject(record);
        setDimensions({
          shape: dimensions.shape ||
            (dimensions.length || dimensions.width || dimensions.height ? "cuboid" : ""),
          unit: dimensions.unit || "mm",
          length: dimensions.length ?? "",
          width: dimensions.width ?? "",
          height: dimensions.height ?? "",
          measurements: {
            diameter: dimensions.measurements?.diameter ?? "",
            innerDiameter: dimensions.measurements?.innerDiameter ?? "",
            outerDiameter: dimensions.measurements?.outerDiameter ?? "",
            radius: dimensions.measurements?.radius ?? "",
            thickness: dimensions.measurements?.thickness ?? "",
            depth: dimensions.measurements?.depth ?? "",
            angle: dimensions.measurements?.angle ?? "",
            sections: Array.isArray(dimensions.measurements?.sections)
              ? dimensions.measurements.sections.map((section) => ({
                  diameter: section.diameter ?? "",
                  length: section.length ?? "",
                }))
              : [],
            customMeasurements: Array.isArray(dimensions.measurements?.customMeasurements)
              ? dimensions.measurements.customMeasurements
              : [],
          },
          components: Array.isArray(dimensions.components)
            ? dimensions.components.map((component) => ({
                ...component,
                unit: component.unit || dimensions.unit || "mm",
                position: {
                  x: component.position?.x ?? "",
                  y: component.position?.y ?? "",
                  z: component.position?.z ?? "",
                },
                instances: Array.isArray(component.instances)
                  ? component.instances.map((instance) => ({
                      x: instance.x ?? "",
                      y: instance.y ?? "",
                      z: instance.z ?? "",
                    }))
                  : [],
                quantity: component.quantity ?? 1,
                measurements: {
                  length: component.measurements?.length ?? "",
                  width: component.measurements?.width ?? "",
                  height: component.measurements?.height ?? "",
                  diameter: component.measurements?.diameter ?? "",
                  innerDiameter: component.measurements?.innerDiameter ?? "",
                  outerDiameter: component.measurements?.outerDiameter ?? "",
                  radius: component.measurements?.radius ?? "",
                  thickness: component.measurements?.thickness ?? "",
                  depth: component.measurements?.depth ?? "",
                  angle: component.measurements?.angle ?? "",
                  sections: Array.isArray(component.measurements?.sections)
                    ? component.measurements.sections.map((section) => ({
                        diameter: section.diameter ?? "",
                        length: section.length ?? "",
                      }))
                    : [],
                  customMeasurements: Array.isArray(component.measurements?.customMeasurements)
                    ? component.measurements.customMeasurements
                    : [],
                },
              }))
            : [],
        });
        setForm({
          productName: record.productName || "",
          productCategories: Array.isArray(record.productCategories) &&
            record.productCategories.length
              ? record.productCategories
              : record.productCategory
                ? [record.productCategory]
                : [],
          description: record.description || "",
          intendedUse: record.intendedUse || "",
          quantity: record.quantity ?? "",
          material: record.material || "",
          materialGrade: record.materialGrade || "",
          process: record.process || "",
          packagingRequirements: record.packagingRequirements || "",
          targetMarket: record.targetMarket || "",
          deliveryLocation: record.deliveryLocation || "",
          requiredDeliveryDate: record.requiredDeliveryDate
            ? new Date(record.requiredDeliveryDate).toISOString().slice(0, 10)
            : "",
          length: dimensions.length ?? "",
          width: dimensions.width ?? "",
          height: dimensions.height ?? "",
          unit: dimensions.unit || "mm",
          tolerances: requirements.tolerances || "",
          surfaceFinish: requirements.surfaceFinish || "",
          standards: requirements.standards || "",
          certifications: requirements.certifications || "",
          additionalRequirements: requirements.additionalRequirements || "",
        });
      } catch (err) {
        if (active) setError(err.message || "Unable to load this project.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProject();

    return () => {
      active = false;
    };
  }, [projectId, router]);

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
    setMessage("");

    if (!form.productCategories.length) {
      setError("Please select at least one product category.");
      return;
    }

    if (!acknowledged) {
      setError("Please confirm that you have reviewed the product information.");
      return;
    }

    const token = localStorage.getItem("customerToken");

    if (!token) {
      router.push("/login");
      return;
    }

    const data = new FormData();

    data.append("productName", form.productName.trim());
    data.append("productCategories", JSON.stringify(form.productCategories));
    data.append("description", form.description.trim());
    data.append("intendedUse", form.intendedUse.trim());
    data.append("quantity", form.quantity);
    data.append("material", form.material.trim());
    data.append("materialGrade", form.materialGrade.trim());
    data.append("process", form.process.trim());
    data.append("packagingRequirements", form.packagingRequirements.trim());
    data.append("targetMarket", form.targetMarket.trim());
    data.append("deliveryLocation", form.deliveryLocation.trim());
    data.append("requiredDeliveryDate", form.requiredDeliveryDate);

    data.append("dimensions", JSON.stringify(dimensions));

    data.append("technicalRequirements", JSON.stringify({
      tolerances: form.tolerances.trim(),
      surfaceFinish: form.surfaceFinish.trim(),
      standards: form.standards.trim(),
      certifications: form.certifications.trim(),
      additionalRequirements: form.additionalRequirements.trim(),
    }));

    try {
      setSaving(true);



      await updateCustomerProject(projectId, data, token);
      await confirmCustomerSpecifications(projectId, token);

      router.push(`/projects/${projectId}/matching`);
    } catch (err) {
      setError(
        err.message ||
        "We could not confirm the specifications. Please review the information and try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main style={{ minHeight: "100vh", padding: 32, background: "#0b1120", color: "#e5e7eb" }}>
        Loading project specifications...
      </main>
    );
  }

  if (!project) {
    return (
      <main style={{ minHeight: "100vh", padding: 32, background: "#0b1120", color: "#e5e7eb" }}>
        <p>{error || "Project not found."}</p>
        <Link href="/projects" style={{ color: "#60a5fa" }}>Back to projects</Link>
      </main>
    );
  }

  const input = (name, label, options = {}) => (
    <label style={labelStyle}>
      {label}
      <input
        style={fieldStyle}
        name={name}
        type={options.type || "text"}
        min={options.min}
        step={options.step}
        value={form[name]}
        onChange={handleChange}
        placeholder={options.placeholder || ""}
      />
    </label>
  );

  const textarea = (name, label, placeholder) => (
    <label style={labelStyle}>
      {label}
      <textarea
        style={{ ...fieldStyle, maxWidth: 760, resize: "vertical" }}
        name={name}
        rows={3}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
      />
    </label>
  );

  return (
    <main style={{
      minHeight: "100vh",
      padding: "36px 18px 60px",
      boxSizing: "border-box",
      background: "#0b1120",
      color: "#e5e7eb",
    }}>
      <div style={{ maxWidth: 940, margin: "0 auto", display: "grid", gap: 22 }}>
        <div>
          <Link href="/projects" style={{ color: "#60a5fa", textDecoration: "none" }}>
            ← Back to projects
          </Link>
          <p style={{ color: "#60a5fa", fontSize: 12, fontWeight: 700, letterSpacing: 1.4, marginTop: 24 }}>
            PRODUCT SOURCING · SPECIFICATION REVIEW
          </p>
          <h1 style={{ fontSize: 30, margin: "8px 0" }}>
            Review your product specifications
          </h1>
          <p style={{ color: "#94a3b8", lineHeight: 1.7, margin: 0 }}>
            Check the information below and add any manufacturing details you know.
            Leave uncertain technical values blank.
          </p>
        </div>

        <div style={{
          padding: 18,
          borderRadius: 10,
          border: "1px solid #854d0e",
          background: "#2a2115",
          color: "#fde68a",
          lineHeight: 1.65,
          fontSize: 13,
        }}>
          <strong>Important about your uploaded file</strong>
          <p style={{ margin: "6px 0 0" }}>
            GMM stores your CAD file or specification sheet for the sourcing process.
            Automatic CAD geometry extraction is not currently available, so the
            technical values below must be entered or checked by you. Do not treat
            blank fields as extracted measurements.
          </p>
          <p style={{ margin: "8px 0 0" }}>
            Uploaded file: <strong>{project.cadFile?.originalName || "No file name available"}</strong>
          </p>
        </div>

        {project.specificationStatus === "Confirmed" && (
          <div style={{
            padding: 14,
            borderRadius: 9,
            border: "1px solid #166534",
            background: "#10251c",
            color: "#86efac",
            fontSize: 13,
          }}>
            These specifications are currently confirmed. Saving changes below will require confirmation again.
          </div>
        )}

        {error && (
          <div role="alert" style={{
            padding: 13,
            borderRadius: 8,
            background: "#351b22",
            border: "1px solid #7f1d1d",
            color: "#fca5a5",
          }}>
            {error}
          </div>
        )}

        {message && (
          <div role="status" style={{
            padding: 13,
            borderRadius: 8,
            background: "#10251c",
            border: "1px solid #166534",
            color: "#86efac",
          }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 18 }}>
          <section style={sectionStyle}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Product information</h2>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 0 }}>
                Core information used to identify suitable manufacturers.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              {input("productName", "Product name *")}
              <fieldset style={{
                ...sectionStyle,
                padding: 14,
                gap: 12,
                border: "1px solid #334155",
              }}>
                <legend style={labelStyle}>
                  Product categories * (select all that apply)
                </legend>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: 12,
                }}>
                  {PRODUCT_CATEGORIES.map((category) => (
                    <label key={category} style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      color: "#cbd5e1",
                      fontSize: 13,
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
              {input("quantity", "Estimated quantity *", { type: "number", min: "1", step: "1" })}
              {input("material", "Preferred material", { placeholder: "If known, e.g. ABS plastic" })}
              {input("materialGrade", "Material grade / specification", { placeholder: "e.g. Food-grade PP, 304 stainless steel" })}
              {input("targetMarket", "Target market", { placeholder: "e.g. Retail consumers in Kenya" })}
              <label style={labelStyle}>
                Manufacturing process
                <select name="process" value={form.process} onChange={handleChange} style={fieldStyle}>
                  <option value="">Not specified</option>
                  <option value="Injection Molding">Injection Molding</option>
                  <option value="CNC Machining">CNC Machining</option>
                  <option value="Sheet Metal Fabrication">Sheet Metal Fabrication</option>
                  <option value="3D Printing">3D Printing</option>
                  <option value="Die Casting">Die Casting</option>
                  <option value="Not Sure">Not Sure</option>
                </select>
              </label>
            </div>

            {textarea("description", "Product description *", "Describe the product and its important features.")}
            {textarea("intendedUse", "Intended product use", "What will the product be used for? Who will use it?")}
            {textarea("packagingRequirements", "Packaging requirements", "e.g. Individual retail boxes, bulk cartons or protective inserts")}
            {textarea("deliveryLocation", "Finished-goods delivery location", "e.g. Nairobi, Kenya or Hamburg, Germany")}
            {input("requiredDeliveryDate", "Required delivery date", { type: "date" })}
          </section>

          <section style={sectionStyle}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Product geometry and dimensions</h2>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 0 }}>
                Optional. Select the closest shape and enter only verified measurements.
                Leave unknown values blank.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              <label style={labelStyle}>
                Product shape
                <select
                  value={dimensions.shape}
                  onChange={(event) => setDimensions((prev) => ({ ...prev, shape: event.target.value }))}
                  style={fieldStyle}
                >
                  <option value="">Not specified</option>
                  <option value="cuboid">Cuboid / rectangular block</option>
                  <option value="cylinder">Cylinder</option>
                  <option value="stepped-cylinder">Stepped cylinder</option>
                  <option value="bottle-profile">Bottle profile</option>
                  <option value="sphere">Sphere</option>
                  <option value="cone">Cone</option>
                  <option value="frustum">Frustum / truncated cone</option>
                  <option value="plate">Plate / sheet</option>
                  <option value="tube">Tube / pipe</option>
                  <option value="rod">Rod / shaft</option>
                  <option value="disc">Disc</option>
                  <option value="ring">Ring / washer</option>
                  <option value="extrusion">Extrusion / profile</option>
                  <option value="polygonal">Polygonal shape</option>
                  <option value="custom">Custom / irregular</option>
                  <option value="multi-component">Multi-component product</option>
                </select>
              </label>

              <label style={labelStyle}>
                Measurement unit
                <select
                  value={dimensions.unit}
                  onChange={(event) => setDimensions((prev) => ({ ...prev, unit: event.target.value }))}
                  style={fieldStyle}
                >
                  <option value="mm">Millimetres (mm)</option>
                  <option value="cm">Centimetres (cm)</option>
                  <option value="m">Metres (m)</option>
                  <option value="in">Inches (in)</option>
                  <option value="ft">Feet (ft)</option>
                </select>
              </label>
            </div>

            {(() => {
              const fieldSets = {
                cuboid: [["length", "Length", true], ["width", "Width", true], ["height", "Height", true]],
                cylinder: [["diameter", "Diameter"], ["height", "Height", true]],
                sphere: [["diameter", "Diameter"], ["radius", "Radius"]],
                cone: [["diameter", "Base diameter"], ["height", "Height", true], ["angle", "Cone angle"]],
                frustum: [["diameter", "Top diameter"], ["outerDiameter", "Bottom diameter"], ["height", "Height", true]],
                plate: [["length", "Length", true], ["width", "Width", true], ["thickness", "Thickness"]],
                tube: [["length", "Length", true], ["outerDiameter", "Outer diameter"], ["innerDiameter", "Inner diameter"]],
                rod: [["length", "Length", true], ["diameter", "Diameter"]],
                disc: [["diameter", "Diameter"], ["thickness", "Thickness"]],
                ring: [["outerDiameter", "Outer diameter"], ["innerDiameter", "Inner diameter"], ["thickness", "Thickness"]],
                extrusion: [["length", "Extrusion length", true], ["width", "Profile width", true], ["height", "Profile height", true]],
                polygonal: [["length", "Length", true], ["width", "Width", true], ["height", "Height", true], ["thickness", "Thickness"]],
                custom: [["length", "Overall length", true], ["width", "Overall width", true], ["height", "Overall height", true], ["depth", "Depth"]],
              };

              const fields = fieldSets[dimensions.shape] || [];
              return fields.length > 0 ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16 }}>
                  {fields.map(([key, label, legacy]) => (
                    <label key={key} style={labelStyle}>
                      {label} ({dimensions.unit})
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={legacy ? dimensions[key] : dimensions.measurements[key]}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDimensions((prev) => legacy
                            ? { ...prev, [key]: value }
                            : { ...prev, measurements: { ...prev.measurements, [key]: value } }
                          );
                        }}
                        style={fieldStyle}
                      />
                    </label>
                  ))}
                </div>
              ) : null;
            })()}

            {dimensions.shape === "stepped-cylinder" && (
              <div style={{ display: "grid", gap: 12 }}>
                <p style={{ color: "#cbd5e1", fontSize: 13, margin: 0 }}>
                  Add cylindrical sections in axial order. Maximum 20 sections.
                </p>
                {(dimensions.measurements.sections || []).map((section, index) => (
                  <div key={index} style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr)) auto",
                    gap: 12,
                    alignItems: "end",
                    padding: 12,
                    border: "1px solid #334155",
                    borderRadius: 8,
                  }}>
                    <label style={labelStyle}>
                      Section {index + 1} diameter ({dimensions.unit})
                      <input type="number" min="0" step="any"
                        value={section.diameter}
                        onChange={(event) => setDimensions((prev) => ({
                          ...prev,
                          measurements: {
                            ...prev.measurements,
                            sections: prev.measurements.sections.map((item, i) =>
                              i === index ? { ...item, diameter: event.target.value } : item
                            ),
                          },
                        }))}
                        style={fieldStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Axial length ({dimensions.unit})
                      <input type="number" min="0" step="any"
                        value={section.length}
                        onChange={(event) => setDimensions((prev) => ({
                          ...prev,
                          measurements: {
                            ...prev.measurements,
                            sections: prev.measurements.sections.map((item, i) =>
                              i === index ? { ...item, length: event.target.value } : item
                            ),
                          },
                        }))}
                        style={fieldStyle}
                      />
                    </label>
                    <button type="button"
                      onClick={() => setDimensions((prev) => ({
                        ...prev,
                        measurements: {
                          ...prev.measurements,
                          sections: prev.measurements.sections.filter((_, i) => i !== index),
                        },
                      }))}
                      style={{ color: "#fca5a5", background: "transparent",
                        border: "1px solid #7f1d1d", borderRadius: 6,
                        padding: "8px 10px", cursor: "pointer" }}
                    >Remove</button>
                  </div>
                ))}
                <button type="button"
                  disabled={(dimensions.measurements.sections || []).length >= 20}
                  onClick={() => setDimensions((prev) => ({
                    ...prev,
                    measurements: {
                      ...prev.measurements,
                      sections: [...(prev.measurements.sections || []),
                        { diameter: "", length: "" }],
                    },
                  }))}
                  style={{ justifySelf: "start", padding: "10px 14px",
                    borderRadius: 7, border: "1px solid #475569",
                    background: "#1e293b", color: "#e2e8f0",
                    cursor: "pointer" }}
                >+ Add section</button>
              </div>
            )}

            {dimensions.shape === "bottle-profile" && (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: 16,
              }}>
                {[
                  ["bodyDiameter", "Body diameter"],
                  ["bodyHeight", "Body height"],
                  ["neckDiameter", "Neck diameter"],
                  ["neckHeight", "Neck height"],
                  ["shoulderHeight", "Shoulder height"],
                ].map(([key, label]) => {
                  const entry = (dimensions.measurements.customMeasurements || [])
                    .find((item) => item.name === key);

                  return (
                    <label key={key} style={labelStyle}>
                      {label} ({dimensions.unit})
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={entry?.value ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDimensions((prev) => {
                            const existing = prev.measurements.customMeasurements || [];
                            const retained = existing.filter((item) => item.name !== key);

                            return {
                              ...prev,
                              measurements: {
                                ...prev.measurements,
                                customMeasurements: value === ""
                                  ? retained
                                  : [...retained, {
                                      name: key,
                                      value,
                                      unit: prev.unit,
                                    }],
                              },
                            };
                          });
                        }}
                        style={fieldStyle}
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {dimensions.shape === "multi-component" && (
              <div style={{ display: "grid", gap: 12 }}>
                <p style={{ color: "#cbd5e1", fontSize: 13, margin: 0 }}>
                  Add each distinct part of the product and describe its geometry separately.
                </p>
                {dimensions.components.map((component, index) => (
                  <div key={index} style={{
                    display: "grid",
                    gap: 12,
                    padding: 14,
                    border: "1px solid #334155",
                    borderRadius: 8,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                      <strong style={{ color: "#e2e8f0" }}>Component {index + 1}</strong>
                      <button
                        type="button"
                        onClick={() => setDimensions((prev) => ({
                          ...prev,
                          components: prev.components.filter((_, i) => i !== index),
                        }))}
                        style={{ color: "#fca5a5", background: "transparent", border: "1px solid #7f1d1d", borderRadius: 6, padding: "6px 10px", cursor: "pointer" }}
                      >
                        Remove
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
                      <label style={labelStyle}>
                        Component name
                        <input
                          value={component.name || ""}
                          onChange={(event) => setDimensions((prev) => ({
                            ...prev,
                            components: prev.components.map((item, i) => i === index ? { ...item, name: event.target.value } : item),
                          }))}
                          style={fieldStyle}
                          placeholder="e.g. Outer casing"
                        />
                      </label>
                      <label style={labelStyle}>
                        Component shape
                        <select
                          value={component.shape || ""}
                          onChange={(event) => setDimensions((prev) => ({
                            ...prev,
                            components: prev.components.map((item, i) => i === index ? { ...item, shape: event.target.value } : item),
                          }))}
                          style={fieldStyle}
                        >
                          <option value="">Not specified</option>
                          <option value="cuboid">Cuboid</option>
                          <option value="cylinder">Cylinder</option>
                          <option value="stepped-cylinder">Stepped cylinder</option>
                          <option value="bottle-profile">Bottle profile</option>
                          <option value="sphere">Sphere</option>
                          <option value="cone">Cone</option>
                          <option value="frustum">Frustum</option>
                          <option value="plate">Plate / sheet</option>
                          <option value="tube">Tube / pipe</option>
                          <option value="rod">Rod / shaft</option>
                          <option value="disc">Disc</option>
                          <option value="ring">Ring / washer</option>
                          <option value="extrusion">Extrusion / profile</option>
                          <option value="polygonal">Polygonal</option>
                          <option value="custom">Custom / irregular</option>
                        </select>
                      </label>
                      <label style={labelStyle}>
                        Quantity
                        <input
                          type="number"
                          min="1"
                          max="100"
                          step="1"
                          value={component.quantity ?? 1}
                          onChange={(event) => {
                            const rawValue = event.target.value;
                            const parsedQuantity = Number(rawValue);

                            setDimensions((prev) => ({
                              ...prev,
                              components: prev.components.map((item, i) => {
                                if (i !== index) return item;

                                const updated = {
                                  ...item,
                                  quantity: rawValue,
                                };

                                if (
                                  Number.isInteger(parsedQuantity) &&
                                  parsedQuantity >= 1 &&
                                  parsedQuantity <= 100
                                ) {
                                  const existingInstances = Array.isArray(item.instances)
                                    ? item.instances
                                    : [];

                                  updated.instances = parsedQuantity > 1
                                    ? Array.from(
                                        { length: parsedQuantity },
                                        (_, instanceIndex) => existingInstances[instanceIndex] || {
                                          x: "",
                                          y: "",
                                          z: "",
                                        }
                                      )
                                    : [];
                                }

                                return updated;
                              }),
                            }));
                          }}
                          style={fieldStyle}
                        />
                      </label>
                      <label style={labelStyle}>
                        Unit
                        <select
                          value={component.unit || dimensions.unit}
                          onChange={(event) => setDimensions((prev) => ({
                            ...prev,
                            components: prev.components.map((item, i) => i === index ? { ...item, unit: event.target.value } : item),
                          }))}
                          style={fieldStyle}
                        >
                          <option value="mm">mm</option>
                          <option value="cm">cm</option>
                          <option value="m">m</option>
                          <option value="in">in</option>
                          <option value="ft">ft</option>
                        </select>
                      </label>
                    </div>
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                      gap: 12,
                      padding: 12,
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}>
                      <div style={{ gridColumn: "1 / -1", color: "#93c5fd", fontSize: 13, fontWeight: 600 }}>
                        Representative / group position (centre, relative to origin, in {component.unit || dimensions.unit})
                      </div>
                      {["x", "y", "z"].map((axis) => (
                        <label key={axis} style={labelStyle}>
                          Position {axis.toUpperCase()}
                          <input
                            type="number"
                            step="any"
                            value={component.position?.[axis] ?? ""}
                            onChange={(event) => setDimensions((prev) => ({
                              ...prev,
                              components: prev.components.map((item, i) => i === index ? {
                                ...item,
                                position: {
                                  ...item.position,
                                  [axis]: event.target.value,
                                },
                              } : item),
                            }))}
                            style={fieldStyle}
                            placeholder="0"
                          />
                        </label>
                      ))}
                      <div style={{ gridColumn: "1 / -1", color: "#94a3b8", fontSize: 12 }}>
                        This is a representative centre position. For repeated components, enter each actual instance position below. Leave unknown coordinates blank.
                      </div>
                    </div>

                    {Number(component.quantity) > 1 && (
                      <div style={{
                        display: "grid",
                        gap: 12,
                        padding: 12,
                        border: "1px solid #475569",
                        borderRadius: 8,
                      }}>
                        <div style={{ color: "#93c5fd", fontSize: 13, fontWeight: 600 }}>
                          Individual instance centre positions ({component.quantity} instances, in {component.unit || dimensions.unit})
                        </div>
                        {(Array.isArray(component.instances) ? component.instances : []).map((instance, instanceIndex) => (
                          <div key={instanceIndex} style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                            gap: 10,
                            padding: 10,
                            border: "1px solid #334155",
                            borderRadius: 6,
                          }}>
                            <div style={{ gridColumn: "1 / -1", color: "#e2e8f0", fontSize: 12, fontWeight: 600 }}>
                              Instance {instanceIndex + 1} — centre coordinates
                            </div>
                            {["x", "y", "z"].map((axis) => (
                              <label key={axis} style={labelStyle}>
                                Position {axis.toUpperCase()}
                                <input
                                  type="number"
                                  step="any"
                                  value={instance?.[axis] ?? ""}
                                  onChange={(event) => setDimensions((prev) => ({
                                    ...prev,
                                    components: prev.components.map((item, i) => {
                                      if (i !== index) return item;

                                      const instances = Array.isArray(item.instances)
                                        ? [...item.instances]
                                        : [];

                                      instances[instanceIndex] = {
                                        ...(instances[instanceIndex] || { x: "", y: "", z: "" }),
                                        [axis]: event.target.value,
                                      };

                                      return { ...item, instances };
                                    }),
                                  }))}
                                  style={fieldStyle}
                                  placeholder="Enter centre coordinate"
                                />
                              </label>
                            ))}
                          </div>
                        ))}
                        <div style={{ color: "#94a3b8", fontSize: 12 }}>
                          Every repeated part needs all three centre coordinates before the assembly preview can show the complete arrangement. Unknown positions may remain blank while you work.
                        </div>
                      </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
                      {["length", "width", "height", "diameter", "innerDiameter", "outerDiameter", "radius", "thickness", "depth", "angle"].map((key) => (
                        <label key={key} style={labelStyle}>
                          {key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={component.measurements?.[key] ?? ""}
                            onChange={(event) => setDimensions((prev) => ({
                              ...prev,
                              components: prev.components.map((item, i) => i === index ? {
                                ...item,
                                measurements: { ...item.measurements, [key]: event.target.value },
                              } : item),
                            }))}
                            style={fieldStyle}
                          />
                        </label>
                      ))}
                    </div>
                    {component.shape === "stepped-cylinder" && (
                      <div style={{ display: "grid", gap: 12 }}>
                        <p style={{ color: "#cbd5e1", fontSize: 13, margin: 0 }}>
                          Add this component's cylindrical sections in axial order.
                          Maximum 20 sections.
                        </p>
                        {(component.measurements?.sections || []).map((section, sectionIndex) => (
                          <div key={sectionIndex} style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr)) auto",
                            gap: 12, alignItems: "end", padding: 12,
                            border: "1px solid #334155", borderRadius: 8,
                          }}>
                            <label style={labelStyle}>
                              Section {sectionIndex + 1} diameter ({component.unit || dimensions.unit})
                              <input type="number" min="0" step="any"
                                value={section.diameter}
                                onChange={(event) => setDimensions((prev) => ({
                                  ...prev,
                                  components: prev.components.map((item, i) => i === index ? {
                                    ...item,
                                    measurements: {
                                      ...item.measurements,
                                      sections: (item.measurements?.sections || []).map((entry, j) =>
                                        j === sectionIndex ? { ...entry, diameter: event.target.value } : entry
                                      ),
                                    },
                                  } : item),
                                }))}
                                style={fieldStyle}
                              />
                            </label>
                            <label style={labelStyle}>
                              Axial length ({component.unit || dimensions.unit})
                              <input type="number" min="0" step="any"
                                value={section.length}
                                onChange={(event) => setDimensions((prev) => ({
                                  ...prev,
                                  components: prev.components.map((item, i) => i === index ? {
                                    ...item,
                                    measurements: {
                                      ...item.measurements,
                                      sections: (item.measurements?.sections || []).map((entry, j) =>
                                        j === sectionIndex ? { ...entry, length: event.target.value } : entry
                                      ),
                                    },
                                  } : item),
                                }))}
                                style={fieldStyle}
                              />
                            </label>
                            <button type="button"
                              onClick={() => setDimensions((prev) => ({
                                ...prev,
                                components: prev.components.map((item, i) => i === index ? {
                                  ...item,
                                  measurements: {
                                    ...item.measurements,
                                    sections: (item.measurements?.sections || []).filter((_, j) => j !== sectionIndex),
                                  },
                                } : item),
                              }))}
                              style={{ color: "#fca5a5", background: "transparent",
                                border: "1px solid #7f1d1d", borderRadius: 6,
                                padding: "8px 10px", cursor: "pointer" }}
                            >Remove</button>
                          </div>
                        ))}
                        <button type="button"
                          disabled={(component.measurements?.sections || []).length >= 20}
                          onClick={() => setDimensions((prev) => ({
                            ...prev,
                            components: prev.components.map((item, i) => i === index ? {
                              ...item,
                              measurements: {
                                ...item.measurements,
                                sections: [...(item.measurements?.sections || []),
                                  { diameter: "", length: "" }],
                              },
                            } : item),
                          }))}
                          style={{ justifySelf: "start", padding: "10px 14px",
                            borderRadius: 7, border: "1px solid #475569",
                            background: "#1e293b", color: "#e2e8f0",
                            cursor: "pointer" }}
                        >+ Add section</button>
                      </div>
                    )}

                    {component.shape === "bottle-profile" && (
                      <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: 12,
                      }}>
                        {[
                          ["bodyDiameter", "Body diameter"],
                          ["bodyHeight", "Body height"],
                          ["neckDiameter", "Neck diameter"],
                          ["neckHeight", "Neck height"],
                          ["shoulderHeight", "Shoulder height"],
                        ].map(([key, label]) => {
                          const entry = (component.measurements?.customMeasurements || [])
                            .find((item) => item.name === key);

                          return (
                            <label key={key} style={labelStyle}>
                              {label} ({component.unit || dimensions.unit})
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={entry?.value ?? ""}
                                onChange={(event) => {
                                  const value = event.target.value;
                                  setDimensions((prev) => ({
                                    ...prev,
                                    components: prev.components.map((item, i) => {
                                      if (i !== index) return item;

                                      const existing = item.measurements?.customMeasurements || [];
                                      const retained = existing.filter((measurement) =>
                                        measurement.name !== key
                                      );

                                      return {
                                        ...item,
                                        measurements: {
                                          ...item.measurements,
                                          customMeasurements: value === ""
                                            ? retained
                                            : [...retained, {
                                                name: key,
                                                value,
                                                unit: item.unit || prev.unit,
                                              }],
                                        },
                                      };
                                    }),
                                  }));
                                }}
                                style={fieldStyle}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}

                    <label style={labelStyle}>
                      Component technical details
                      <textarea
                        rows={2}
                        value={component.technicalRequirements || ""}
                        onChange={(event) => setDimensions((prev) => ({
                          ...prev,
                          components: prev.components.map((item, i) => i === index ? { ...item, technicalRequirements: event.target.value } : item),
                        }))}
                        style={{ ...fieldStyle, resize: "vertical" }}
                        placeholder="Optional tolerances, finish or other details"
                      />
                    </label>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setDimensions((prev) => ({
                    ...prev,
                    components: [...prev.components, {
                      name: "",
                      shape: "",
                      quantity: 1,
                      unit: prev.unit || "mm",
                      measurements: { sections: [], customMeasurements: [] },
                      position: { x: "", y: "", z: "" },
                      technicalRequirements: "",
                    }],
                  }))}
                  style={{ justifySelf: "start", padding: "10px 14px", borderRadius: 7, border: "1px solid #475569", background: "#1e293b", color: "#e2e8f0", cursor: "pointer" }}
                >
                  + Add component
                </button>
              </div>
            )}
            <ProductGeometryPreview dimensions={dimensions} />
          </section>

          <section style={sectionStyle}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Technical and quality requirements</h2>
              <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 0 }}>
                Optional sourcing details. Leave blank if unknown or not applicable.
              </p>
            </div>

            {textarea("tolerances", "Dimensional tolerances", "e.g. ±0.1 mm, if specified")}
            {textarea("surfaceFinish", "Surface finish", "e.g. polished, matte, Ra value, if specified")}
            {textarea("standards", "Applicable standards", "e.g. ISO, ASTM or other required standards")}
            {textarea("certifications", "Required certifications", "e.g. material, safety or industry certifications")}
            {textarea("additionalRequirements", "Additional manufacturing requirements", "Packaging, colour, testing, assembly or other requirements")}
          </section>

          <section style={sectionStyle}>
            <label style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
              color: "#e2e8f0",
              lineHeight: 1.6,
              fontSize: 14,
            }}>
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
                style={{ marginTop: 4 }}
              />
              <span>
                I have reviewed the product information, corrected anything I know
                to be inaccurate, and left unknown technical values blank. I understand
                that these specifications will be used for manufacturer sourcing.
              </span>
            </label>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button
                type="submit"
                disabled={saving || !acknowledged}
                style={{
                  padding: "13px 20px",
                  border: 0,
                  borderRadius: 8,
                  color: "#fff",
                  background: saving || !acknowledged ? "#475569" : "#2563eb",
                  fontWeight: 700,
                  cursor: saving || !acknowledged ? "not-allowed" : "pointer",
                }}
              >
                {saving ? "Saving and confirming..." : "Confirm specifications"}
              </button>

              <Link href="/projects" style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "12px 16px",
                border: "1px solid #475569",
                borderRadius: 8,
                color: "#cbd5e1",
                textDecoration: "none",
                fontSize: 14,
              }}>
                Back to projects
              </Link>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}
