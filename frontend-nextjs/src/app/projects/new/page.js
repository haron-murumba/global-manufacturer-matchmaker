
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCustomerProject } from "@/lib/api";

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


export default function CreateProjectPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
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
    preferredRegion: "",
    preferredCountry: "",
  });

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  }

  function toggleCategory(category) {
    setFormData((current) => ({
      ...current,
      productCategories: current.productCategories.includes(category)
        ? current.productCategories.filter((item) => item !== category)
        : [...current.productCategories, category],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (formData.productCategories.length === 0) {
      setError("Please select at least one product category.");
      return;
    }

    if (!file) {
      setError("Please upload a CAD file or specification sheet.");
      return;
    }

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      if (key !== "productCategories") {
        data.append(key, value);
      }
    });

    data.append(
      "productCategories",
      JSON.stringify(formData.productCategories)
    );

    data.append("cadFile", file);

    try {
      const token = localStorage.getItem("customerToken");

      if (!token) {
        router.push("/login");
        return;
      }

      setLoading(true);
      const result = await createCustomerProject(data, token);

      router.push(`/projects/${result.project._id}/review`);
    } catch (err) {
      setError(err.message || "Project creation failed.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "13px 14px",
    marginTop: "9px",
    background: "#0b1220",
    color: "#e5e7eb",
    border: "1px solid #334155",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    color: "#cbd5e1",
    fontSize: "14px",
    fontWeight: "600",
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0b1120",
      color: "#e5e7eb",
      padding: "40px 20px",
      boxSizing: "border-box",
    }}>
      <div style={{
        maxWidth: "900px",
        margin: "0 auto",
      }}>
        <button
          type="button"
          onClick={() => router.push("/projects")}
          style={{
            background: "transparent",
            color: "#60a5fa",
            border: "none",
            cursor: "pointer",
            fontSize: "14px",
            marginBottom: "25px",
          }}
        >
          ← Back to Projects
        </button>

        <h1 style={{
          fontSize: "28px",
          fontWeight: "700",
          marginBottom: "8px",
        }}>
          Create New Project
        </h1>

        <p style={{ color: "#94a3b8", marginBottom: "28px" }}>
          Enter your product and manufacturing requirements.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "20px",
            padding: "30px",
            background: "#151d2b",
            border: "1px solid #29364a",
            borderRadius: "14px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
          }}
        >
          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            Product Name *
            <input
              style={inputStyle}
              name="productName"
              value={formData.productName}
              onChange={handleChange}
              placeholder="e.g. Smart water bottle"
              required
            />
          </label>

          <fieldset style={{
            border: "1px solid #334155",
            borderRadius: "8px",
            padding: "16px",
            gridColumn: "1 / -1",
            display: "grid",
            gap: "12px",
          }}>
            <legend style={{ color: "#cbd5e1", fontSize: "14px", fontWeight: 600 }}>
              Product Categories * (select all that apply)
            </legend>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "12px",
            }}>
              {PRODUCT_CATEGORIES.map((category) => (
                <label key={category} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  color: "#cbd5e1",
                  fontSize: "13px",
                  cursor: "pointer",
                }}>
                  <input
                    type="checkbox"
                    checked={formData.productCategories.includes(category)}
                    onChange={() => toggleCategory(category)}
                  />
                  {category}
                </label>
              ))}
            </div>
            <small style={{ color: "#94a3b8" }}>
              Choose every category that describes your product.
            </small>
          </fieldset>

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            Product Description *
            <textarea
              style={{ ...inputStyle, resize: "vertical" }}
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your product..."
              rows={4}
              required
            />
          </label>

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            Intended Product Use
            <textarea
              style={{ ...inputStyle, resize: "vertical" }}
              name="intendedUse"
              value={formData.intendedUse}
              onChange={handleChange}
              placeholder="What will the product be used for? Who will use it?"
              rows={3}
            />
            <small style={{ display: "block", color: "#94a3b8", marginTop: "7px", fontWeight: "400" }}>
              Describe the application and operating environment, if known.
            </small>
          </label>

          <label style={labelStyle}>
            Target Market
            <input
              style={inputStyle}
              name="targetMarket"
              value={formData.targetMarket}
              onChange={handleChange}
              placeholder="e.g. Retail consumers in Kenya, industrial buyers in Europe"
            />
          </label>

          <label style={labelStyle}>
            Estimated Quantity *
            <input
              style={inputStyle}
              type="number"
              name="quantity"
              min="1"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="e.g. 1000"
              required
            />
          </label>

          <label style={labelStyle}>
            Preferred Material
            <input
              style={inputStyle}
              name="material"
              value={formData.material}
              onChange={handleChange}
              placeholder="e.g. ABS Plastic"
            />
          </label>

          <label style={labelStyle}>
            Material Grade / Specification
            <input
              style={inputStyle}
              name="materialGrade"
              value={formData.materialGrade}
              onChange={handleChange}
              placeholder="e.g. Food-grade PP, ABS grade, 304 stainless steel"
            />
            <small style={{ display: "block", color: "#94a3b8", marginTop: "7px", fontWeight: "400" }}>
              Enter the exact grade where known. Leave blank if not specified.
            </small>
          </label>

          <label style={labelStyle}>
            Manufacturing Process
            <select
              style={inputStyle}
              name="process"
              value={formData.process}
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

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            Packaging Requirements
            <textarea
              style={{ ...inputStyle, resize: "vertical" }}
              name="packagingRequirements"
              value={formData.packagingRequirements}
              onChange={handleChange}
              placeholder="e.g. Individual retail boxes, bulk cartons, protective inserts"
              rows={3}
            />
          </label>

          <label style={labelStyle}>
            Preferred Manufacturing Region (Optional)
            <select
              style={inputStyle}
              name="preferredRegion"
              value={formData.preferredRegion}
              onChange={handleChange}
            >
              <option value="">Any region</option>
              <option value="Asia">Asia</option>
              <option value="Europe">Europe</option>
            </select>
          </label>

          <label style={labelStyle}>
            Preferred Manufacturing Country (Optional)
            <input
              style={inputStyle}
              name="preferredCountry"
              value={formData.preferredCountry}
              onChange={handleChange}
              placeholder="e.g. Germany, China, Kenya"
              maxLength={100}
            />
            <small style={{
              display: "block",
              color: "#94a3b8",
              marginTop: "8px",
              fontWeight: "400",
            }}>
              Leave blank to consider manufacturers across the selected region.
            </small>
          </label>

          <label style={labelStyle}>
            Finished-Goods Delivery Location
            <input
              style={inputStyle}
              name="deliveryLocation"
              value={formData.deliveryLocation}
              onChange={handleChange}
              placeholder="e.g. Nairobi, Kenya or Hamburg, Germany"
            />
            <small style={{ display: "block", color: "#94a3b8", marginTop: "7px", fontWeight: "400" }}>
              Where should the completed goods be delivered? This is different from the preferred supplier country.
            </small>
          </label>

          <label style={labelStyle}>
            Required Delivery Date
            <input
              style={inputStyle}
              type="date"
              name="requiredDeliveryDate"
              value={formData.requiredDeliveryDate}
              onChange={handleChange}
            />
            <small style={{ display: "block", color: "#94a3b8", marginTop: "7px", fontWeight: "400" }}>
              Leave blank if your delivery date has not been decided.
            </small>
          </label>

          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
            CAD File / Specification Sheet *
            <input
              style={{
                ...inputStyle,
                padding: "11px",
              }}
              type="file"
              accept=".step,.stp,.iges,.igs,.pdf"
              onChange={(e) => setFile(e.target.files[0] || null)}
              required
            />
            <small style={{
              display: "block",
              color: "#94a3b8",
              marginTop: "8px",
              fontWeight: "400",
            }}>
              STEP, STP, IGES or PDF. Maximum 25 MB.
            </small>
          </label>

          {error && (
            <p style={{ color: "#f87171" }} role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: loading ? "#475569" : "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "14px 20px",
              fontSize: "15px",
              fontWeight: "700",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Uploading..." : "Create Project →"}
          </button>
        </form>
      </div>
    </main>
  );
}
