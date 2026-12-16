
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getSupplierRFQs,
  submitSupplierQuotation,
  getSupplierNotifications,
  markSupplierNotificationRead,
  markAllSupplierNotificationsRead,
} from "@/lib/api";

export default function SupplierRFQPage() {
  const router = useRouter();

  const [rfqs, setRfqs] = useState([]);
  const [manufacturer, setManufacturer] = useState(null);
  const [selectedRFQ, setSelectedRFQ] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [currentTime, setCurrentTime] = useState(0);

  const [form, setForm] = useState({
    unitPrice: "",
    totalPrice: "",
    currency: "USD",
    leadTime: "",
    paymentTerms: "",
    notes: "",
  });

  const loadRFQs = useCallback(async (token) => {
    setLoading(true);
    setError("");

    try {
      const result = await getSupplierRFQs(token);
      setRfqs(result.rfqs || []);
    } catch (err) {
      setError(err.message || "Unable to load your RFQs.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async (token) => {
    setNotificationLoading(true);
    setNotificationError("");

    try {
      const result = await getSupplierNotifications(token);
      setNotifications(result.notifications || []);
      setUnreadCount(result.unreadCount || 0);
    } catch (err) {
      setNotificationError(
        err.message || "Unable to load supplier notifications."
      );
    } finally {
      setNotificationLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("manufacturerToken");

    if (!token) {
      router.replace("/supplier/login");
      return;
    }

    Promise.resolve().then(() => {
      try {
        const savedManufacturer = localStorage.getItem("manufacturer");

        if (savedManufacturer) {
          setManufacturer(JSON.parse(savedManufacturer));
        }
      } catch {
        localStorage.removeItem("manufacturer");
      }

      loadRFQs(token);
      loadNotifications(token);
    });
  }, [router, loadRFQs, loadNotifications]);

  useEffect(() => {
    const updateCurrentTime = () => setCurrentTime(Date.now());

    const initialUpdate = setTimeout(updateCurrentTime, 0);
    const intervalId = setInterval(updateCurrentTime, 60_000);

    return () => {
      clearTimeout(initialUpdate);
      clearInterval(intervalId);
    };
  }, []);

  async function handleMarkNotificationRead(notificationId) {
    const token = localStorage.getItem("manufacturerToken");
    if (!token) return;

    try {
      await markSupplierNotificationRead(notificationId, token);

      const wasUnread = notifications.some(
        (item) => item._id === notificationId && !item.isRead
      );

      setNotifications((current) =>
        current.map((item) =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      if (wasUnread) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }

      setNotificationError("");
    } catch (err) {
      setNotificationError(
        err.message || "Unable to mark notification as read."
      );
    }
  }

  async function handleMarkAllNotificationsRead() {
    const token = localStorage.getItem("manufacturerToken");
    if (!token || unreadCount === 0) return;

    try {
      await markAllSupplierNotificationsRead(token);
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
      setNotificationError("");
    } catch (err) {
      setNotificationError(
        err.message || "Unable to update supplier notifications."
      );
    }
  }

  function logout() {
    localStorage.removeItem("manufacturerToken");
    localStorage.removeItem("manufacturer");
    router.replace("/supplier/login");
  }

  function openQuotation(rfq) {
    setSelectedRFQ(rfq);
    setSuccess("");
    setError("");

    const quotation = rfq.quotation || {};

    setForm({
      unitPrice: quotation.unitPrice ?? "",
      totalPrice: quotation.totalPrice ?? "",
      currency: rfq.currency || quotation.currency || "USD",
      leadTime: quotation.leadTime || "",
      paymentTerms: quotation.paymentTerms || "",
      notes: quotation.notes || "",
    });
  }

  async function handleResponse(event, status) {
    event.preventDefault();

    if (!selectedRFQ) return;

    const token = localStorage.getItem("manufacturerToken");

    const savedManufacturer = localStorage.getItem("manufacturer");

    let manufacturerId = null;

    try {
        manufacturerId = savedManufacturer
          ? JSON.parse(savedManufacturer)?.id
          : null;
    } catch {
        manufacturerId = null;
    }

    if (!token || !manufacturerId) {
      setError("Your supplier session or manufacturer details are missing.");
      return;
    }

    if (
      status === "Submitted" &&
      (
        form.unitPrice === "" ||
        Number(form.unitPrice) < 0 ||
        !Number.isFinite(Number(form.unitPrice))
      )
    ) {
      setError("Enter a valid unit price.");
      return;
    }

    if (
      form.totalPrice !== "" &&
      (
        !Number.isFinite(Number(form.totalPrice)) ||
        Number(form.totalPrice) < 0
      )
    ) {
      setError("Enter a valid total price.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const quotationData = {
        status,
        notes: form.notes,
      };

      if (status === "Submitted") {
        quotationData.unitPrice = Number(form.unitPrice);

        if (form.totalPrice !== "") {
          quotationData.totalPrice = Number(form.totalPrice);
        }

        quotationData.currency = form.currency;
        quotationData.leadTime = form.leadTime;
        quotationData.paymentTerms = form.paymentTerms;
      }

      await submitSupplierQuotation(
        selectedRFQ._id,
        manufacturerId,
        quotationData,
        token
      );

      setSuccess(
        status === "Submitted"
          ? "Your quotation has been submitted successfully."
          : "You have declined this RFQ."
      );

      setSelectedRFQ(null);
      await loadRFQs(token);
    } catch (err) {
      setError(err.message || "Unable to update your response.");
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = rfqs.filter(
    (rfq) =>
      rfq.quotation?.status === "Pending" &&
      rfq.status === "Sent"
  ).length;

  const submittedCount = rfqs.filter(
    (rfq) => rfq.quotation?.status === "Submitted"
  ).length;

  const declinedCount = rfqs.filter(
    (rfq) => rfq.quotation?.status === "Declined"
  ).length;

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm text-blue-400 hover:underline"
            >
              Global Manufacturer Matchmaker
            </Link>

            <h1 className="mt-3 text-3xl font-bold">
              Supplier Workspace
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              {manufacturer?.companyName || "Manage your sourcing invitations"}
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            Sign Out
          </button>
        </header>

        {error && (
          <div className="mb-5 rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-800 bg-green-950 p-4 text-sm text-green-300">
            {success}
          </div>
        )}

        <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-blue-600/20 px-2.5 py-1 text-xs font-semibold text-blue-300">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-400">
                Updates about RFQ invitations and quotation outcomes.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const token = localStorage.getItem("manufacturerToken");
                  if (token) loadNotifications(token);
                }}
                disabled={notificationLoading}
                className="rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
              >
                {notificationLoading ? "Refreshing..." : "Refresh"}
              </button>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllNotificationsRead}
                  className="rounded-lg border border-blue-800 px-3 py-2 text-sm text-blue-300 hover:bg-blue-950"
                >
                  Mark all as read
                </button>
              )}
            </div>
          </div>

          {notificationError && (
            <p className="mb-4 rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-300">
              {notificationError}
            </p>
          )}

          {notificationLoading && notifications.length === 0 ? (
            <p className="py-5 text-center text-sm text-slate-400">
              Loading notifications...
            </p>
          ) : notifications.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-700 py-7 text-center">
              <p className="text-sm text-slate-300">You&apos;re all caught up.</p>
              <p className="mt-1 text-xs text-slate-500">
                Supplier updates will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <article
                  key={notification._id}
                  className={`rounded-lg border p-4 ${
                    notification.isRead
                      ? "border-slate-800 bg-slate-950/50"
                      : "border-blue-900/70 bg-blue-950/20"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-100">
                          {notification.title || "Supplier update"}
                        </h3>
                        {!notification.isRead && (
                          <span className="rounded-full bg-blue-600/20 px-2 py-0.5 text-xs text-blue-300">
                            New
                          </span>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                        {notification.message}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {notification.createdAt &&
                          !Number.isNaN(new Date(notification.createdAt).getTime())
                          ? new Date(notification.createdAt).toLocaleString()
                          : "Date unavailable"}
                      </p>
                    </div>

                    {!notification.isRead && (
                      <button
                        type="button"
                        onClick={() =>
                          handleMarkNotificationRead(notification._id)
                        }
                        className="shrink-0 self-start rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <p className="text-sm text-slate-400">Pending responses</p>
            <p className="mt-2 text-3xl font-bold">{pendingCount}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <p className="text-sm text-slate-400">Submitted quotations</p>
            <p className="mt-2 text-3xl font-bold">{submittedCount}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <p className="text-sm text-slate-400">Declined invitations</p>
            <p className="mt-2 text-3xl font-bold">{declinedCount}</p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">My RFQ Invitations</h2>
              <p className="mt-1 text-sm text-slate-400">
                Requests assigned to your manufacturer account.
              </p>
            </div>

            <button
              onClick={() => {
                const token = localStorage.getItem("manufacturerToken");
                if (token) loadRFQs(token);
              }}
              disabled={loading}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-slate-400">
              Loading your RFQ invitations...
            </p>
          ) : rfqs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-700 py-12 text-center">
              <h3 className="font-medium">No RFQ invitations yet</h3>
              <p className="mt-2 text-sm text-slate-400">
                New requests assigned to your company will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {rfqs.map((rfq) => {
                const status = rfq.quotation?.status || "Pending";
                const rfqClosed =
                  rfq.status === "Completed" || rfq.status === "Cancelled";
                const quotationDeadline = rfq.quotationDeadline
                  ? new Date(rfq.quotationDeadline)
                  : null;

                if (
                  quotationDeadline &&
                  !Number.isNaN(quotationDeadline.getTime())
                ) {
                  quotationDeadline.setUTCHours(23, 59, 59, 999);
                }

                const deadlinePassed = Boolean(
                  quotationDeadline &&
                  !Number.isNaN(quotationDeadline.getTime()) &&
                  currentTime > quotationDeadline.getTime()
                );
                const displayStatus = rfq.isAwarded
                  ? (rfq.awardOutcome ||
                    (rfq.isSelectedSupplier ? "Selected" : "Not Selected"))
                  : rfq.status === "Cancelled"
                    ? "Cancelled"
                    : rfq.status === "Completed"
                      ? "Responses complete"
                      : status;

                return (
                  <article
                    key={rfq._id}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-4 sm:p-5"
                  >
                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
                      <div>
                        <h3 className="text-lg font-semibold">
                          {rfq.title}
                        </h3>

                        <p className="mt-1 text-sm text-slate-400">
                          Project: {rfq.project?.productName || "Sourcing project"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          displayStatus === "Selected"
                            ? "bg-green-950 text-green-300"
                            : displayStatus === "Not Selected"
                              ? "bg-slate-800 text-slate-300"
                              : status === "Submitted"
                                ? "bg-green-950 text-green-300"
                                : status === "Declined"
                                  ? "bg-red-950 text-red-300"
                                  : "bg-amber-950 text-amber-300"
                        }`}
                      >
                        {displayStatus}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <p className="text-slate-500">Quantity</p>
                        <p className="mt-1">{rfq.quantity}</p>
                      </div>

                      <div>
                        <p className="text-slate-500">Material</p>
                        <p className="mt-1">{rfq.material || "Not specified"}</p>
                      </div>

                      <div>
                        <p className="text-slate-500">Process</p>
                        <p className="mt-1">{rfq.process || "Not specified"}</p>
                      </div>

                      <div>
                        <p className="text-slate-500">Quotation deadline</p>
                        <p className="mt-1">
                          {rfq.quotationDeadline
                            ? new Date(rfq.quotationDeadline).toLocaleDateString(undefined, {
                                timeZone: "UTC",
                              })
                            : "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-slate-200">
                          Product Requirements
                        </h4>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Review these requirements carefully before preparing your quotation.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs font-medium text-slate-500">Intended use</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                            {rfq.intendedUse?.trim() || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">Material grade</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                            {rfq.materialGrade?.trim() || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">Packaging requirements</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                            {rfq.packagingRequirements?.trim() || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">Target market</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                            {rfq.targetMarket?.trim() || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">Finished-goods delivery location</p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                            {rfq.deliveryLocation?.trim() || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">Required delivery date</p>
                          <p className="mt-1 text-slate-200">
                            {rfq.requiredDeliveryDate
                              ? new Date(rfq.requiredDeliveryDate).toLocaleDateString()
                              : "Not specified"}
                          </p>
                        </div>
                      </div>

                      {rfq.specifications?.trim() && (
                        <div className="mt-4 border-t border-slate-800 pt-4">
                          <p className="text-xs font-medium text-slate-500">
                            Additional specifications
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                            {rfq.specifications}
                          </p>
                        </div>
                      )}
                    </div>

                    {(() => {
                      const geometry = rfq.projectDimensions || {};
                      const technical = rfq.projectTechnicalRequirements || {};

                      const shapeLabels = {
                        cuboid: "Cuboid / rectangular block",
                        cylinder: "Cylinder",
                        sphere: "Sphere",
                        cone: "Cone",
                        frustum: "Frustum / truncated cone",
                        plate: "Plate / sheet",
                        tube: "Tube / pipe",
                        rod: "Rod / shaft",
                        disc: "Disc",
                        ring: "Ring / washer",
                        extrusion: "Extrusion / profile",
                        polygonal: "Polygonal",
                        custom: "Custom / irregular",
                        "multi-component": "Multi-component product",
                        "stepped-cylinder": "Stepped cylinder",
                        "bottle-profile": "Bottle profile",
                      };

                      const fieldSets = {
                        cuboid: [["length", "Length"], ["width", "Width"], ["height", "Height"]],
                        cylinder: [["diameter", "Diameter"], ["height", "Height"]],
                        sphere: [["diameter", "Diameter"], ["radius", "Radius"]],
                        cone: [["diameter", "Base diameter"], ["height", "Height"], ["angle", "Cone angle"]],
                        frustum: [["diameter", "Top diameter"], ["outerDiameter", "Bottom diameter"], ["height", "Height"]],
                        plate: [["length", "Length"], ["width", "Width"], ["thickness", "Thickness"]],
                        tube: [["length", "Length"], ["outerDiameter", "Outer diameter"], ["innerDiameter", "Inner diameter"]],
                        rod: [["length", "Length"], ["diameter", "Diameter"]],
                        disc: [["diameter", "Diameter"], ["thickness", "Thickness"]],
                        ring: [["outerDiameter", "Outer diameter"], ["innerDiameter", "Inner diameter"], ["thickness", "Thickness"]],
                        extrusion: [["length", "Extrusion length"], ["width", "Profile width"], ["height", "Profile height"]],
                        polygonal: [["length", "Length"], ["width", "Width"], ["height", "Height"], ["thickness", "Thickness"]],
                        custom: [["length", "Overall length"], ["width", "Overall width"], ["height", "Overall height"], ["depth", "Depth"]],
                        "stepped-cylinder": [],
                        "bottle-profile": [],
                      };

                      const unit = geometry.unit || "mm";
                      const hasLegacyDimensions = ["length", "width", "height"].some(
                        (key) => geometry[key] !== undefined && geometry[key] !== null && geometry[key] !== ""
                      );
                      const shape = geometry.shape || (hasLegacyDimensions ? "cuboid" : "");
                      const measurements = geometry.measurements || {};

                      const productFields = (fieldSets[shape] || fieldSets.cuboid || [])
                        .map(([key, label]) => ({
                          label,
                          value: ["length", "width", "height"].includes(key)
                            ? geometry[key] ?? measurements[key]
                            : measurements[key] ?? geometry[key],
                        }))
                        .filter((item) => item.value !== undefined && item.value !== null && item.value !== "");

                      const customMeasurements = Array.isArray(measurements.customMeasurements)
                        ? measurements.customMeasurements.filter((item) => item.name && item.value !== undefined && item.value !== null && item.value !== "")
                        : [];

                      const components = Array.isArray(geometry.components) ? geometry.components : [];

                      const technicalFields = [
                        ["tolerances", "Dimensional tolerances"],
                        ["surfaceFinish", "Surface finish"],
                        ["standards", "Applicable standards"],
                        ["certifications", "Required certifications"],
                        ["additionalRequirements", "Additional requirements"],
                      ].filter(([key]) => technical[key]?.trim());

                      const hasGeometry = Boolean(
                        shape || productFields.length || customMeasurements.length || components.length
                      );
                      const hasTechnical = technicalFields.length > 0;

                      return (
                        <section className="mt-5 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
                          <div className="mb-4">
                            <h4 className="text-sm font-semibold text-slate-200">
                              Product Geometry & Dimensions
                            </h4>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              Product shape, verified measurements and manufacturing quality requirements.
                            </p>
                          </div>

                          {!hasGeometry && !hasTechnical ? (
                            <p className="text-sm text-slate-400">
                              Geometry and dimensional requirements were not specified for this RFQ.
                            </p>
                          ) : (
                            <>
                              {hasGeometry && (
                                <div className="space-y-4">
                                  {shape && (
                                    <div>
                                      <p className="text-xs font-medium text-slate-500">Product shape</p>
                                      <p className="mt-1 text-sm text-slate-200">
                                        {shapeLabels[shape] || shape}
                                      </p>
                                    </div>
                                  )}

                                  {productFields.length > 0 && (
                                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                      {productFields.map((item) => (
                                        <div key={item.label}>
                                          <p className="text-xs font-medium text-slate-500">{item.label}</p>
                                          <p className="mt-1 text-slate-200">
                                            {item.value} {unit}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {Array.isArray(measurements.sections) && measurements.sections.length > 0 && (
                                    <div>
                                      <p className="mb-2 text-xs font-medium text-slate-500">Stepped-cylinder sections</p>
                                      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                        {measurements.sections.map((section, index) => (
                                          <div key={index} className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
                                            <p className="text-xs text-slate-500">Section {index + 1}</p>
                                            <p className="mt-1 text-slate-200">
                                              Diameter: {section.diameter} {unit}
                                            </p>
                                            <p className="mt-1 text-slate-200">
                                              Length: {section.length} {unit}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {customMeasurements.length > 0 && (
                                    <div>
                                      <p className="mb-2 text-xs font-medium text-slate-500">Custom measurements</p>
                                      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                        {customMeasurements.map((item, index) => (
                                          <div key={index}>
                                            <p className="text-xs text-slate-500">{item.name}</p>
                                            <p className="mt-1 text-slate-200">
                                              {item.value} {item.unit || unit}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {components.length > 0 && (
                                    <div className="space-y-3">
                                      <p className="text-xs font-medium text-slate-500">Product components</p>
                                      {components.map((component, index) => {
                                        const componentFields = (fieldSets[component.shape] || [])
                                          .map(([key, label]) => ({
                                            label,
                                            value: component.measurements?.[key],
                                          }))
                                          .filter((item) => item.value !== undefined && item.value !== null && item.value !== "");

                                        const componentCustom = Array.isArray(component.measurements?.customMeasurements)
                                          ? component.measurements.customMeasurements.filter(
                                              (item) => item.name && item.value !== undefined && item.value !== null && item.value !== ""
                                            )
                                          : [];

                                        return (
                                          <div key={index} className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <p className="text-sm font-semibold text-slate-200">
                                                {component.name || "Component " + (index + 1)}
                                              </p>
                                              <p className="text-xs text-slate-400">
                                                Quantity: {component.quantity ?? 1}
                                              </p>
                                            </div>

                                            <p className="mt-1 text-xs text-slate-400">
                                              Shape: {shapeLabels[component.shape] || component.shape || "Not specified"}
                                              {" · "}Unit: {component.unit || unit}
                                            </p>

                                            {componentFields.length > 0 && (
                                              <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                                {componentFields.map((item) => (
                                                  <div key={item.label}>
                                                    <p className="text-xs text-slate-500">{item.label}</p>
                                                    <p className="mt-1 text-slate-200">
                                                      {item.value} {component.unit || unit}
                                                    </p>
                                                  </div>
                                                ))}
                                              </div>
                                            )}

                                            {Array.isArray(component.measurements?.sections) && component.measurements.sections.length > 0 && (
                                              <div className="mt-3">
                                                <p className="mb-2 text-xs font-medium text-slate-500">Stepped-cylinder sections</p>
                                                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                                  {component.measurements.sections.map((section, sectionIndex) => (
                                                    <div key={sectionIndex} className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
                                                      <p className="text-xs text-slate-500">Section {sectionIndex + 1}</p>
                                                      <p className="mt-1 text-slate-200">
                                                        Diameter: {section.diameter} {component.unit || unit}
                                                      </p>
                                                      <p className="mt-1 text-slate-200">
                                                        Length: {section.length} {component.unit || unit}
                                                      </p>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            )}

                                            {componentCustom.length > 0 && (
                                              <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                                {componentCustom.map((item, customIndex) => (
                                                  <div key={customIndex}>
                                                    <p className="text-xs text-slate-500">{item.name}</p>
                                                    <p className="mt-1 text-slate-200">
                                                      {item.value} {item.unit || component.unit || unit}
                                                    </p>
                                                  </div>
                                                ))}
                                              </div>
                                            )}

                                            {component.technicalRequirements?.trim() && (
                                              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-300">
                                                {component.technicalRequirements}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}

                              {hasTechnical && (
                                <div className="mt-4 border-t border-slate-800 pt-4">
                                  <p className="mb-3 text-xs font-medium text-slate-500">
                                    Technical & Quality Requirements
                                  </p>
                                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                    {technicalFields.map(([key, label]) => (
                                      <div key={key}>
                                        <p className="text-xs font-medium text-slate-500">{label}</p>
                                        <p className="mt-1 whitespace-pre-wrap break-words text-slate-200">
                                          {technical[key]}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </section>
                      );
                    })()}

                    {rfq.isAwarded && (
                      <div className="mt-5 rounded-lg border border-slate-700 bg-slate-900 p-4">
                        <p className="text-sm font-semibold text-slate-200">
                          RFQ closed — quotation is read-only
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          {rfq.isSelectedSupplier
                            ? "Your quotation was selected. This RFQ is closed and no further changes or responses are accepted."
                            : "This RFQ was awarded to another supplier. Your submitted quotation is retained as read-only history."}
                        </p>
                      </div>
                    )}

                    {status === "Pending" && deadlinePassed && !rfqClosed && !rfq.isAwarded && (
                      <p className="mt-5 rounded-lg border border-amber-800/60 bg-amber-950/30 p-4 text-sm leading-6 text-amber-300">
                        Deadline passed — quotation responses are now closed.
                      </p>
                    )}

                    {status === "Pending" && !deadlinePassed && !rfqClosed && !rfq.isAwarded && (
                      <button
                        onClick={() => openQuotation(rfq)}
                        className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500"
                      >
                        Respond to RFQ
                      </button>
                    )}

                    {status === "Submitted" && (
                      <p className="mt-4 text-sm text-green-400">
                        Quotation submitted: {rfq.quotation?.currency || "USD"}{" "}
                        {rfq.quotation?.totalPrice ?? "Price not available"}
                      </p>
                    )}

                    {status === "Declined" && (
                      <p className="mt-4 text-sm text-slate-400">
                        You declined this invitation.
                      </p>
                    )}

                    {rfqClosed && (
                      <p className="mt-4 text-sm text-slate-400">
                        {rfq.isAwarded
                          ? rfq.isSelectedSupplier
                            ? "Congratulations! Your quotation was selected. This RFQ is now closed."
                            : "This RFQ was awarded to another supplier. Your quotation history is preserved."
                          : rfq.status === "Cancelled"
                            ? "This RFQ was cancelled."
                            : "The response period is complete. No further responses are accepted."}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {selectedRFQ && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:items-center sm:p-4">
            <div className="my-auto w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6 sm:gap-4">
                <div>
                  <h2 className="text-xl font-bold">Respond to RFQ</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {selectedRFQ.title}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedRFQ(null)}
                  disabled={saving}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close quotation form"
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={(event) => handleResponse(event, "Submitted")}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Unit price *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.unitPrice}
                      onChange={(e) =>
                        setForm({ ...form, unitPrice: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Total price
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.totalPrice}
                      onChange={(e) =>
                        setForm({ ...form, totalPrice: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                      placeholder="Leave blank to calculate"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Currency
                    </label>
                    <select
                      value={form.currency}
                      disabled
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="KES">KES</option>
                      <option value="CNY">CNY</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Lead time
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={form.leadTime}
                      onChange={(e) =>
                        setForm({ ...form, leadTime: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                      placeholder="e.g. 30 days"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Payment terms
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={form.paymentTerms}
                    onChange={(e) =>
                      setForm({ ...form, paymentTerms: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                    placeholder="e.g. 30% deposit, 70% before shipment"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Additional notes
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                    placeholder="Add production, packaging or delivery details..."
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-between">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={(event) => handleResponse(event, "Declined")}
                    className="w-full rounded-lg border border-red-800 px-4 py-3 text-sm font-medium text-red-300 hover:bg-red-950 disabled:opacity-50 sm:w-auto"
                  >
                    Decline RFQ
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50 sm:w-auto"
                  >
                    {saving ? "Submitting..." : "Submit Quotation"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
