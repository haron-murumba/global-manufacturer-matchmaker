

const express = require("express");
const mongoose = require("mongoose");

const RFQ = require("../models/RFQ");
const Project = require("../models/Project");
const Manufacturer = require("../models/Manufacturer");
const { calculateManufacturerMatch, findManufacturerMatches } = require("../services/manufacturerMatching");
const Notification = require("../models/Notification");
const manufacturerAuth = require('../middleware/manufacturerAuth');
const adminAuth = require("../middleware/adminAuth");
const customerAuth = require("../middleware/customerAuth");
const { matchesProjectGeography } = require("../services/manufacturerGeography");

const router = express.Router();

const CUSTOMER_SUPPLIER_DISCLOSURE_VERSION = "supplier-rfq-disclosure-v1";

const buildVerificationSnapshot = (manufacturer) => ({
  capturedAt: new Date(),
  companyName: manufacturer.companyName || "",
  country: manufacturer.country || "",
  verificationStatus: manufacturer.verificationStatus || "Unverified",
  verificationSubmittedAt: manufacturer.verificationSubmittedAt || null,
  reviewedAt: manufacturer.reviewedAt || null,
  evidence: (manufacturer.verificationDocuments || []).map((document) => ({
    documentType: document.documentType,
    capabilityType: document.capabilityType,
    capabilityValue: document.capabilityValue,
    reviewStatus: document.reviewStatus,
    uploadedAt: document.uploadedAt || null,
    reviewedAt: document.reviewedAt || null,
  })),
});

const toSupplierQuotationResponse = (quotation) => {
  if (!quotation) return null;
  const result = quotation.toObject
    ? quotation.toObject()
    : { ...quotation };
  delete result.verificationSnapshot;
  return result;
};


const populateRFQ = (query) =>
  query
    .populate("project", "productName quantity material process dimensions technicalRequirements")
    .populate(
      "quotations.manufacturer",
      "companyName country city"
    )
    .populate(
      "selectedManufacturer",
      "companyName country city"
    );

const validDate = (value) => {
  if (!value) return true;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();

  const deadlineDay = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );

  const todayDay = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  return deadlineDay >= todayDay;
};

const getQuotationDeadlineEnd = (value) => {
  if (!value) return null;

  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime())) return null;

  deadline.setUTCHours(23, 59, 59, 999);
  return deadline;
};

const isQuotationDeadlinePassed = (value, now = new Date()) => {
  const deadlineEnd = getQuotationDeadlineEnd(value);
  return Boolean(deadlineEnd && now > deadlineEnd);
};

const validDeadlineOrder = (quotationDeadline, deliveryDeadline) => {
  if (!quotationDeadline || !deliveryDeadline) return true;

  const quotationDate = new Date(quotationDeadline);
  const deliveryDate = new Date(deliveryDeadline);

  const quotationDay = Date.UTC(
    quotationDate.getUTCFullYear(),
    quotationDate.getUTCMonth(),
    quotationDate.getUTCDate()
  );

  const deliveryDay = Date.UTC(
    deliveryDate.getUTCFullYear(),
    deliveryDate.getUTCMonth(),
    deliveryDate.getUTCDate()
  );

  return deliveryDay >= quotationDay;
};

const isActiveRFQDuplicate = (error) =>
  error?.code === 11000 &&
  (
    error?.keyPattern?.project ||
    error?.message?.includes("one_active_rfq_per_project")
  );

// GET: Find compatible verified manufacturers for an RFQ project
router.get("/matches/:projectId", adminAuth, async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (project.specificationStatus !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Project specifications must be confirmed first.",
      });
    }

    const manufacturers = await Manufacturer.find({
      verificationStatus: "Verified",
    });

    const matches = findManufacturerMatches(project, manufacturers);

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to find compatible manufacturers.",
    });
  }
});

// Create RFQ and assign it to verified manufacturers
router.post("/", adminAuth, async (req, res) => {
  try {
    const {
      projectId,
      title,
      quantity,
      material,
      process,
      deliveryLocation,
      deliveryDeadline,
      quotationDeadline,
      specifications,
      manufacturerIds,
    } = req.body;

    const qty = Number(quantity);

    if (!mongoose.Types.ObjectId.isValid(projectId || "")) {
      return res.status(400).json({
        message: "A valid project is required.",
      });
    }

    if (!title || !title.trim() || !Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        message: "RFQ title and a valid quantity are required.",
      });
    }

    if (
      !validDate(deliveryDeadline) ||
      !validDate(quotationDeadline)
    ) {
      return res.status(400).json({
        message: "One or more deadline dates are invalid.",
      });
    }
    if (!validDeadlineOrder(quotationDeadline, deliveryDeadline)) {
      return res.status(400).json({
        message: "Delivery deadline cannot be earlier than the quotation deadline.",
      });
    }


    if (
      !Array.isArray(manufacturerIds) ||
      manufacturerIds.length === 0
    ) {
      return res.status(400).json({
        message: "Select at least one manufacturer.",
      });
    }

    const uniqueIds = [...new Set(manufacturerIds.map(String))];

    if (uniqueIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        message: "Invalid manufacturer ID.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        message: "Project not found.",
      });
    }

    const existingActiveRFQ = await RFQ.findOne({
      project: projectId,
      status: { $in: ["Draft", "Sent"] },
    }).select("_id title status");

    if (existingActiveRFQ) {
      return res.status(409).json({
        success: false,
        message:
          "This project already has an active RFQ. Complete or cancel it before starting another round.",
        existingRFQId: existingActiveRFQ._id,
      });
    }

    if (project.specificationStatus !== "Confirmed") {
      return res.status(400).json({
        message:
          "Customer specifications must be confirmed before creating an RFQ.",
      });
    }

    const manufacturers = await Manufacturer.find({
      _id: { $in: uniqueIds },
      verificationStatus: "Verified",
    });

    if (manufacturers.length !== uniqueIds.length) {
      return res.status(400).json({
        message: "All selected manufacturers must be verified.",
      });
    }

    // Enforce material and manufacturing-process compatibility on the backend.
    // Use the confirmed project specifications, not values submitted by the client.
    const incompatibleManufacturers = manufacturers
      .map((manufacturer) => {
        const match = calculateManufacturerMatch(project, manufacturer);

        return match.eligible
          ? null
          : {
              companyName: manufacturer.companyName,
              missing: match.missing || [],
            };
      })
      .filter(Boolean);

    if (incompatibleManufacturers.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "One or more selected manufacturers do not support the project's required material and manufacturing process.",
        incompatibleManufacturers,
      });
    }

    const rfq = await RFQ.create({
      project: projectId,
      title: title.trim(),
      quantity: qty,
      material: project.material,
      process: project.process,
      projectDimensionsSnapshot: project.dimensions || null,
      projectTechnicalRequirementsSnapshot: project.technicalRequirements || null,
      intendedUse: project.intendedUse || "",
      materialGrade: project.materialGrade || "",
      packagingRequirements: project.packagingRequirements || "",
      targetMarket: project.targetMarket || "",
      deliveryLocation: project.deliveryLocation || deliveryLocation || "",
      requiredDeliveryDate: project.requiredDeliveryDate || null,
      deliveryDeadline: deliveryDeadline || undefined,
      quotationDeadline: quotationDeadline || undefined,
      specifications,
      status: "Sent",
      quotations: uniqueIds.map((manufacturerId) => {
        const manufacturer = manufacturers.find(
          (item) => String(item._id) === String(manufacturerId)
        );
        return {
          manufacturer: manufacturerId,
          status: "Pending",
          verificationSnapshot: buildVerificationSnapshot(manufacturer),
        };
      }),
    });

        // Notify every manufacturer assigned to this RFQ.
    try {
      await Notification.insertMany(
        manufacturers.map((manufacturer) => ({
          recipientType: "Manufacturer",
          recipient: manufacturer._id,
          type: "RFQ_ASSIGNED",
          title: "New RFQ Assigned",
          message: `You have been invited to submit a quotation for "${rfq.title}".`,
          relatedRFQ: rfq._id,
          relatedProject: project._id,
        }))
      );
    } catch (notificationError) {
      console.error(
        "RFQ notification creation failed:",
        notificationError.message
      );
    }

    const populatedRFQ = await populateRFQ(
      RFQ.findById(rfq._id)
    );

    res.status(201).json({
      success: true,
      message: "RFQ created and assigned successfully.",
      rfq: populatedRFQ,
    });
  } catch (error) {
    if (isActiveRFQDuplicate(error)) {
      return res.status(409).json({
        success: false,
        message: "This project already has an active RFQ. Complete or cancel it before starting another round.",
      });
    }

    console.error("Create RFQ error:", error);
    return res.status(500).json({
      message: "Could not create RFQ.",
    });
  }
});



// POST: Create an RFQ for a project owned by the authenticated customer.
router.post("/customer", customerAuth, async (req, res) => {
  try {
    const {
      projectId,
      title,
      quantity,
      currency,
      deliveryLocation,
      deliveryDeadline,
      quotationDeadline,
      specifications,
      manufacturerIds,
      supplierDisclosureConsent,
      supplierDisclosureConsentVersion,
      moqAcknowledgement,
    } = req.body;

    if (
      supplierDisclosureConsent !== true ||
      supplierDisclosureConsentVersion !== CUSTOMER_SUPPLIER_DISCLOSURE_VERSION
    ) {
      return res.status(400).json({
        success: false,
        message: "Please review and accept the supplier disclosure before sending this RFQ.",
      });
    }

    const qty = Number(quantity);
    const rfqCurrency = String(currency || "USD").trim().toUpperCase();

    if (!["USD", "EUR", "GBP", "KES", "CNY"].includes(rfqCurrency)) {
      return res.status(400).json({
        success: false,
        message: "Select a supported RFQ currency.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(projectId || "")) {
      return res.status(400).json({
        success: false,
        message: "A valid project is required.",
      });
    }

    if (!title || !title.trim() || !Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({
        success: false,
        message: "RFQ title and a valid quantity are required.",
      });
    }

    if (!validDate(deliveryDeadline) || !validDate(quotationDeadline)) {
      return res.status(400).json({
        success: false,
        message: "One or more deadline dates are invalid.",
      });
    }
    if (!validDeadlineOrder(quotationDeadline, deliveryDeadline)) {
      return res.status(400).json({
        success: false,
        message: "Delivery deadline cannot be earlier than the quotation deadline.",
      });
    }


    if (!Array.isArray(manufacturerIds) || manufacturerIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one manufacturer.",
      });
    }

    const uniqueIds = [...new Set(manufacturerIds.map(String))];

    if (uniqueIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "Invalid manufacturer ID.",
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      customer: req.customer.customerId,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or you do not have access to it.",
      });
    }

    const existingActiveRFQ = await RFQ.findOne({
      project: project._id,
      status: { $in: ["Draft", "Sent"] },
    }).select("_id title status");

    if (existingActiveRFQ) {
      return res.status(409).json({
        success: false,
        message:
          "This project already has an active RFQ. Complete or cancel it before starting another round.",
        existingRFQId: existingActiveRFQ._id,
      });
    }

    if (project.specificationStatus !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Confirm your project specifications before creating an RFQ.",
      });
    }

    const manufacturers = await Manufacturer.find({
      _id: { $in: uniqueIds },
      verificationStatus: "Verified",
    });

    if (manufacturers.length !== uniqueIds.length) {
      return res.status(400).json({
        success: false,
        message: "All selected manufacturers must be verified.",
      });
    }

    const belowMOQManufacturers = manufacturers.filter(
      (manufacturer) =>
        Number.isFinite(Number(manufacturer.minimumOrderQuantity)) &&
        Number(manufacturer.minimumOrderQuantity) > 0 &&
        qty < Number(manufacturer.minimumOrderQuantity)
    );

    if (belowMOQManufacturers.length && moqAcknowledgement !== true) {
      return res.status(400).json({
        success: false,
        message:
          "Acknowledgement is required when the requested quantity is below a selected manufacturer's minimum order quantity.",
      });
    }

    const incompatibleManufacturers = [];
    const locationExcludedManufacturers = [];

    for (const manufacturer of manufacturers) {
      const match = calculateManufacturerMatch(project, manufacturer);

      if (!match.eligible) {
        incompatibleManufacturers.push({
          companyName: manufacturer.companyName,
          missing: match.missing || [],
        });
        continue;
      }

      if (!matchesProjectGeography(project, manufacturer)) {
        locationExcludedManufacturers.push(manufacturer.companyName);
      }
    }

    if (incompatibleManufacturers.length > 0) {
      return res.status(400).json({
        success: false,
        message: "One or more selected manufacturers are not technically compatible.",
        incompatibleManufacturers,
      });
    }

    if (locationExcludedManufacturers.length > 0) {
      return res.status(400).json({
        success: false,
        message: "One or more selected manufacturers do not match your geographic preference.",
        locationExcludedManufacturers,
      });
    }

    const rfq = await RFQ.create({
      project: project._id,
      title: title.trim(),
      quantity: qty,
      currency: rfqCurrency,
      material: project.material,
      process: project.process,
      projectDimensionsSnapshot: project.dimensions || null,
      projectTechnicalRequirementsSnapshot: project.technicalRequirements || null,
      intendedUse: project.intendedUse || "",
      materialGrade: project.materialGrade || "",
      packagingRequirements: project.packagingRequirements || "",
      targetMarket: project.targetMarket || "",
      deliveryLocation: project.deliveryLocation || deliveryLocation || "",
      requiredDeliveryDate: project.requiredDeliveryDate || null,
      deliveryDeadline: deliveryDeadline || undefined,
      quotationDeadline: quotationDeadline || undefined,
      specifications,
      supplierDisclosureConsent: {
        granted: true,
        disclosureVersion: CUSTOMER_SUPPLIER_DISCLOSURE_VERSION,
        grantedAt: new Date(),
        customerId: req.customer.customerId,
        manufacturerIds: uniqueIds,
      },
      status: "Sent",
      quotations: uniqueIds.map((manufacturerId) => {
        const manufacturer = manufacturers.find(
          (item) => String(item._id) === String(manufacturerId)
        );
        return {
          manufacturer: manufacturerId,
          status: "Pending",
          verificationSnapshot: buildVerificationSnapshot(manufacturer),
        };
      }),
    });

    try {
      await Notification.insertMany(
        manufacturers.map((manufacturer) => ({
          recipientType: "Manufacturer",
          recipient: manufacturer._id,
          type: "RFQ_ASSIGNED",
          title: "New RFQ Assigned",
          message: `You have been invited to submit a quotation for "${rfq.title}".`,
          relatedRFQ: rfq._id,
          relatedProject: project._id,
        }))
      );
    } catch (notificationError) {
      console.error(
        "Customer RFQ notification creation failed:",
        notificationError.message
      );
    }

    const populatedRFQ = await populateRFQ(RFQ.findById(rfq._id));

    return res.status(201).json({
      success: true,
      message: "RFQ created and assigned successfully.",
      rfq: populatedRFQ,
    });
  } catch (error) {
    if (isActiveRFQDuplicate(error)) {
      return res.status(409).json({
        success: false,
        message: "This project already has an active RFQ. Complete or cancel it before starting another round.",
      });
    }

    console.error("Create customer RFQ error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create RFQ.",
    });
  }
});

// GET: View RFQs belonging to the authenticated customer's projects.
router.get("/customer/my-rfqs", customerAuth, async (req, res) => {
  try {
    const customerId = req.customer.customerId;

    const projects = await Project.find({
      customer: customerId,
    }).select("_id");

    const projectIds = projects.map((project) => project._id);

    const rfqs = await populateRFQ(
      RFQ.find({
        project: { $in: projectIds },
      }).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: rfqs.length,
      rfqs,
    });
  } catch (error) {
    console.error("Fetch customer RFQs error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve your RFQs.",
    });
  }
});

// Get all RFQs
router.get("/", adminAuth, async (req, res) => {
  try {
    const rfqs = await populateRFQ(
      RFQ.find().sort({ createdAt: -1 })
    );

    res.json({
      success: true,
      count: rfqs.length,
      rfqs,
    });
  } catch (error) {
    console.error("Fetch RFQs error:", error);
    res.status(500).json({
      message: "Could not retrieve RFQs.",
    });
  }
});

// GET: View RFQs assigned to the authenticated manufacturer
router.get('/supplier/my-rfqs', manufacturerAuth, async (req, res) => {
  try {
    const manufacturerId = req.manufacturer.manufacturerId;

    const rfqs = await RFQ.find({
      'quotations.manufacturer': manufacturerId,
    })
      .populate('project', 'productName dimensions technicalRequirements')
      .populate('quotations.manufacturer', 'companyName country city')
      .sort({ createdAt: -1 });

    const supplierRFQs = rfqs.map((rfq) => {
      const quotation = rfq.quotations.find(
        (item) =>
          item.manufacturer &&
          item.manufacturer._id.toString() === manufacturerId
      );

      const selectedManufacturerId = rfq.selectedManufacturer
        ? String(rfq.selectedManufacturer._id || rfq.selectedManufacturer)
        : null;
      const isAwarded = Boolean(selectedManufacturerId);
      const isSelectedSupplier =
        selectedManufacturerId === String(manufacturerId);

      return {
        _id: rfq._id,
        title: rfq.title,
        quantity: rfq.quantity,
        currency: rfq.currency || "USD",
        material: rfq.material,
        process: rfq.process,
        deliveryLocation: rfq.deliveryLocation,
        intendedUse: rfq.intendedUse || "",
        materialGrade: rfq.materialGrade || "",
        packagingRequirements: rfq.packagingRequirements || "",
        targetMarket: rfq.targetMarket || "",
        requiredDeliveryDate: rfq.requiredDeliveryDate || null,
        specifications: rfq.specifications || "",
        deliveryDeadline: rfq.deliveryDeadline,
        quotationDeadline: rfq.quotationDeadline,
        status: rfq.status,
        isAwarded,
        isSelectedSupplier,
        awardOutcome: !isAwarded
          ? "Awaiting Decision"
          : isSelectedSupplier
            ? "Selected"
            : "Not Selected",
        project: rfq.project,
        projectDimensions:
          rfq.projectDimensionsSnapshot || rfq.project?.dimensions || null,
        projectTechnicalRequirements:
          rfq.projectTechnicalRequirementsSnapshot ||
          rfq.project?.technicalRequirements ||
          null,
        quotation: toSupplierQuotationResponse(quotation),
      };
    });

    res.status(200).json({
      success: true,
      count: supplierRFQs.length,
      rfqs: supplierRFQs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve supplier RFQs.',
    });
  }
});

// Get one RFQ
router.get("/:rfqId", adminAuth, async (req, res) => {
  try {
    const { rfqId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(rfqId)) {
      return res.status(400).json({
        message: "Invalid RFQ ID.",
      });
    }

    const rfq = await populateRFQ(
      RFQ.findById(rfqId)
    );

    if (!rfq) {
      return res.status(404).json({
        message: "RFQ not found.",
      });
    }

    res.json({
      success: true,
      rfq,
    });
  } catch (error) {
    console.error("Fetch single RFQ error:", error);
    res.status(500).json({
      message: "Could not retrieve RFQ.",
    });
  }
});

// Submit or decline a manufacturer's quotation
router.patch(
  '/:rfqId/quotations/:manufacturerId',
  manufacturerAuth,
  async (req, res) => {
    try {
      const { rfqId, manufacturerId } = req.params;

      if (req.manufacturer.manufacturerId !== manufacturerId) {
        return res.status(403).json({
          success: false,
          message: "You can only respond to RFQs assigned to your account.",
        });
      }

      const {
        status,
        unitPrice,
        totalPrice,
        currency,
        leadTime,
        paymentTerms,
        notes,
      } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(rfqId) ||
        !mongoose.Types.ObjectId.isValid(manufacturerId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid RFQ or manufacturer ID.",
        });
      }

      if (!["Submitted", "Declined"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be Submitted or Declined.",
        });
      }

      const rfq = await RFQ.findById(rfqId);

      if (!rfq) {
        return res.status(404).json({
          success: false,
          message: "RFQ not found.",
        });
      }

      if (rfq.status !== "Sent") {
        return res.status(400).json({
          success: false,
          message: "This RFQ is no longer accepting responses.",
        });
      }

      const now = new Date();

      if (isQuotationDeadlinePassed(rfq.quotationDeadline, now)) {
        return res.status(400).json({
          success: false,
          message: "The quotation submission deadline has passed.",
        });
      }

      const quotation = rfq.quotations.find(
        (item) => item.manufacturer.toString() === manufacturerId
      );

      if (!quotation) {
        return res.status(404).json({
          success: false,
          message: "Manufacturer is not assigned to this RFQ.",
        });
      }

      if (quotation.status !== "Pending") {
        return res.status(409).json({
          success: false,
          message: "This manufacturer has already responded.",
        });
      }

      const fieldsToSet = {
        "quotations.$[quote].status": status,
        "quotations.$[quote].respondedAt": now,
        "quotations.$[quote].respondedBy": manufacturerId,
      };

      if (status === "Submitted") {
        const textFields = [
          { name: "leadTime", value: leadTime, max: 120 },
          { name: "paymentTerms", value: paymentTerms, max: 500 },
          { name: "notes", value: notes, max: 2000 },
        ];

        const normalizedText = {};

        for (const field of textFields) {
          if (
            field.value !== undefined &&
            field.value !== null &&
            typeof field.value !== "string"
          ) {
            return res.status(400).json({
              success: false,
              message: `${field.name} must be text.`,
            });
          }

          const value = String(field.value ?? "").trim();

          if (value.length > field.max) {
            return res.status(400).json({
              success: false,
              message: `${field.name} cannot exceed ${field.max} characters.`,
            });
          }

          normalizedText[field.name] = value;
        }

        const quotationCurrency = String(currency || "USD")
          .trim()
          .toUpperCase();

        if (!["USD", "EUR", "GBP", "KES", "CNY"].includes(quotationCurrency)) {
          return res.status(400).json({
            success: false,
            message: "Select a supported quotation currency.",
          });
        }

        if (quotationCurrency !== String(rfq.currency || "USD").toUpperCase()) {
          return res.status(400).json({
            success: false,
            message: `This RFQ requires quotations in ${rfq.currency || "USD"}.`,
          });
        }

        const price = Number(unitPrice);

        if (
          unitPrice === undefined ||
          unitPrice === "" ||
          !Number.isFinite(price) ||
          price < 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Enter a valid unit price.",
          });
        }

        let finalTotal;

        if (totalPrice === undefined || totalPrice === "") {
          finalTotal = price * rfq.quantity;
        } else {
          finalTotal = Number(totalPrice);

          if (!Number.isFinite(finalTotal) || finalTotal < 0) {
            return res.status(400).json({
              success: false,
              message: "Enter a valid total price.",
            });
          }
        }

        Object.assign(fieldsToSet, {
          "quotations.$[quote].unitPrice": price,
          "quotations.$[quote].totalPrice": finalTotal,
          "quotations.$[quote].currency": quotationCurrency,
          "quotations.$[quote].leadTime": normalizedText.leadTime,
          "quotations.$[quote].paymentTerms": normalizedText.paymentTerms,
          "quotations.$[quote].notes": normalizedText.notes,
          "quotations.$[quote].submittedAt": now,
        });
      }

      // Atomically update only this manufacturer's pending invitation.
      // The RFQ itself deliberately remains Sent until a customer awards it.
      const updated = await RFQ.findOneAndUpdate(
        {
          _id: rfqId,
          status: "Sent",
          quotations: {
            $elemMatch: {
              manufacturer: manufacturerId,
              status: "Pending",
            },
          },
          $or: [
            { quotationDeadline: null },
            {
              quotationDeadline: {
                $gte: new Date(
                  Date.UTC(
                    now.getUTCFullYear(),
                    now.getUTCMonth(),
                    now.getUTCDate()
                  )
                ),
              },
            },
          ],
        },
        {
          $set: fieldsToSet,
        },
        {
          new: true,
          runValidators: true,
          arrayFilters: [
            {
              "quote.manufacturer": manufacturerId,
              "quote.status": "Pending",
            },
          ],
        }
      );

      if (!updated) {
        return res.status(409).json({
          success: false,
          message:
            "Your invitation may already have been answered, or the RFQ deadline has passed. Refresh and check its current status.",
        });
      }

      // Notify the customer only after the response is successfully saved.
      try {
        const project = await Project.findById(rfq.project).select(
          "customer productName"
        );

        if (project && project.customer) {
          const submitted = status === "Submitted";

          await Notification.create({
            recipientType: "Customer",
            recipient: project.customer,
            type: submitted
              ? "QUOTATION_SUBMITTED"
              : "QUOTATION_DECLINED",
            title: submitted
              ? "New Supplier Quotation"
              : "Supplier Declined RFQ",
            message: submitted
              ? `A supplier has submitted a quotation for "${rfq.title}".`
              : `A supplier has declined to quote for "${rfq.title}".`,
            relatedRFQ: rfq._id,
            relatedProject: project._id,
          });
        }
      } catch (notificationError) {
        console.error(
          "Customer quotation notification failed:",
          notificationError.message
        );
      }

      // Return only this supplier's quotation.
      // Never expose competing manufacturers' prices, terms, or notes.
      const supplierRFQ = await RFQ.findById(rfqId)
        .populate("project", "productName")
        .populate("quotations.manufacturer", "companyName country city");

      if (!supplierRFQ) {
        return res.status(404).json({
          success: false,
          message: "RFQ not found after quotation update.",
        });
      }

      const supplierQuotation = supplierRFQ.quotations.find(
        (item) =>
          item.manufacturer &&
          String(item.manufacturer._id) === String(manufacturerId)
      );

      if (!supplierQuotation) {
        return res.status(404).json({
          success: false,
          message: "Your quotation could not be retrieved.",
        });
      }

      const selectedManufacturerId = supplierRFQ.selectedManufacturer
        ? String(
            supplierRFQ.selectedManufacturer._id ||
            supplierRFQ.selectedManufacturer
          )
        : null;

      const isAwarded = Boolean(selectedManufacturerId);
      const isSelectedSupplier =
        selectedManufacturerId === String(manufacturerId);

      return res.json({
        success: true,
        message: "Quotation updated successfully.",
        rfq: {
          _id: supplierRFQ._id,
          title: supplierRFQ.title,
          quantity: supplierRFQ.quantity,
          currency: supplierRFQ.currency || "USD",
          material: supplierRFQ.material,
          process: supplierRFQ.process,
          deliveryLocation: supplierRFQ.deliveryLocation,
          intendedUse: supplierRFQ.intendedUse || "",
          materialGrade: supplierRFQ.materialGrade || "",
          packagingRequirements: supplierRFQ.packagingRequirements || "",
          targetMarket: supplierRFQ.targetMarket || "",
          requiredDeliveryDate: supplierRFQ.requiredDeliveryDate || null,
          specifications: supplierRFQ.specifications || "",
          deliveryDeadline: supplierRFQ.deliveryDeadline,
          quotationDeadline: supplierRFQ.quotationDeadline,
          status: supplierRFQ.status,
          isAwarded,
          isSelectedSupplier,
          awardOutcome: !isAwarded
            ? "Awaiting Decision"
            : isSelectedSupplier
              ? "Selected"
              : "Not Selected",
          project: supplierRFQ.project,
          quotation: toSupplierQuotationResponse(supplierQuotation),
        },
      });
    } catch (error) {
      console.error("Update quotation error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update quotation.",
      });
    }
  }
);

// Award an RFQ to a manufacturer (project owner only)
router.patch("/customer/:rfqId/award", customerAuth, async (req, res) => {
  try {
    const { rfqId } = req.params;
    const { manufacturerId } = req.body;
    const customerId = req.customer.customerId;

    if (
      !mongoose.Types.ObjectId.isValid(rfqId) ||
      !mongoose.Types.ObjectId.isValid(manufacturerId || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid RFQ or manufacturer ID.",
      });
    }

    const rfq = await RFQ.findById(rfqId);

    if (!rfq) {
      return res.status(404).json({
        success: false,
        message: "RFQ not found.",
      });
    }

    const project = await Project.findOne({
      _id: rfq.project,
      customer: customerId,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "RFQ not found for this customer.",
      });
    }

    if (rfq.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "A cancelled RFQ cannot be awarded.",
      });
    }

    if (rfq.selectedManufacturer) {
      return res.status(409).json({
        success: false,
        message: "This RFQ has already been awarded.",
      });
    }

    if (rfq.status !== "Sent") {
      return res.status(409).json({
        success: false,
        message: "Only active, sent RFQs can be awarded.",
      });
    }

    const deadlinePassed = isQuotationDeadlinePassed(
      rfq.quotationDeadline
    );

    const pendingSuppliers = rfq.quotations.filter(
      (item) => item.status === "Pending"
    );

    if (pendingSuppliers.length > 0 && !deadlinePassed) {
      return res.status(409).json({
        success: false,
        message:
          "This RFQ cannot be awarded while invited suppliers are still pending. Wait until all suppliers respond or the quotation deadline passes.",
        pendingSuppliers: pendingSuppliers.length,
      });
    }

    const submittedQuotations = rfq.quotations.filter(
      (item) => item.status === "Submitted"
    );

    if (submittedQuotations.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This RFQ cannot be awarded without a submitted quotation.",
      });
    }

    const quotation = rfq.quotations.find(
      (item) => item.manufacturer.toString() === manufacturerId
    );

    if (!quotation || quotation.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Only a manufacturer with a submitted quotation can be selected.",
      });
    }

    const awardTime = new Date();

    const now = new Date();
    const startOfTodayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const awardConditions = {
      _id: rfq._id,
      status: "Sent",
      $or: [
        { selectedManufacturer: null },
        { selectedManufacturer: { $exists: false } },
      ],
      $and: [
        {
          quotations: {
            $elemMatch: {
              manufacturer: manufacturerId,
              status: "Submitted",
            },
          },
        },
        {
          $or: [
            {
              quotations: {
                $not: {
                  $elemMatch: { status: "Pending" },
                },
              },
            },
            {
              quotationDeadline: { $lt: startOfTodayUtc },
            },
          ],
        },
      ],
    };

    const awardedRFQ = await RFQ.findOneAndUpdate(
      awardConditions,
      {
        $set: {
          selectedManufacturer: manufacturerId,
          awardedAt: awardTime,
          status: "Completed",
        },
      },
      { new: true, runValidators: true }
    );

    if (!awardedRFQ) {
      return res.status(409).json({
        success: false,
        message:
          "The RFQ could not be awarded because its status or supplier responses changed. Refresh and try again.",
      });
    }

    try {
      await Notification.create({
        recipientType: "Manufacturer",
        recipient: manufacturerId,
        type: "RFQ_AWARDED",
        title: "Congratulations! RFQ Awarded",
        message: `Your quotation for "${awardedRFQ.title}" has been selected. The buyer has awarded this RFQ to your company.`,
        relatedRFQ: awardedRFQ._id,
        relatedProject: awardedRFQ.project,
      });
    } catch (notificationError) {
      console.error(
        "Customer RFQ award notification failed:",
        notificationError.message
      );
    }

    // Notify other suppliers who submitted quotations but were not selected.
    const otherSubmittedSupplierIds = [
      ...new Set(
        awardedRFQ.quotations
          .filter(
            (quotation) =>
              quotation.status === "Submitted" &&
              quotation.manufacturer &&
              quotation.manufacturer.toString() !== manufacturerId
          )
          .map((quotation) => quotation.manufacturer.toString())
      ),
    ];

    const nonWinnerNotificationResults = await Promise.allSettled(
      otherSubmittedSupplierIds.map((supplierId) =>
        Notification.create({
          recipientType: "Manufacturer",
          recipient: supplierId,
          type: "RFQ_NOT_SELECTED",
          title: "RFQ Awarded to Another Supplier",
          message: `The buyer has awarded "${awardedRFQ.title}" to another supplier. Thank you for submitting your quotation.`,
          relatedRFQ: awardedRFQ._id,
          relatedProject: awardedRFQ.project,
        })
      )
    );

    nonWinnerNotificationResults.forEach((result) => {
      if (result.status === "rejected") {
        console.error(
          "Non-winning supplier notification failed:",
          result.reason?.message || result.reason
        );
      }
    });

    const populatedRFQ = await populateRFQ(
      RFQ.findById(awardedRFQ._id)
    );

    return res.json({
      success: true,
      message: "Supplier successfully selected for this RFQ.",
      rfq: populatedRFQ,
    });
  } catch (error) {
    console.error("Customer award RFQ error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not award this RFQ.",
    });
  }
});

// Award an RFQ to a manufacturer (administrator only)
router.patch("/:rfqId/award", adminAuth, async (req, res) => {
  try {
    const { rfqId } = req.params;
    const { manufacturerId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(rfqId) ||
      !mongoose.Types.ObjectId.isValid(manufacturerId || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid RFQ or manufacturer ID.",
      });
    }

    const rfq = await RFQ.findById(rfqId);

    if (!rfq) {
      return res.status(404).json({
        success: false,
        message: "RFQ not found.",
      });
    }

    if (rfq.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "A cancelled RFQ cannot be awarded.",
      });
    }

    if (rfq.selectedManufacturer) {
      return res.status(409).json({
        success: false,
        message: "This RFQ has already been awarded.",
      });
    }

    if (rfq.status !== "Sent") {
      return res.status(409).json({
        success: false,
        message: "Only active, sent RFQs can be awarded.",
      });
    }

    // Ensure suppliers have a fair opportunity to respond.
    const deadlinePassed = isQuotationDeadlinePassed(
      rfq.quotationDeadline
    );

    const pendingSuppliers = rfq.quotations.filter(
      (item) => item.status === "Pending"
    );

    if (pendingSuppliers.length > 0 && !deadlinePassed) {
      return res.status(409).json({
        success: false,
        message:
          "This RFQ cannot be awarded while invited suppliers are still pending. Wait until all suppliers respond or the quotation deadline passes.",
        pendingSuppliers: pendingSuppliers.length,
      });
    }

    const submittedQuotations = rfq.quotations.filter(
      (item) => item.status === "Submitted"
    );

    if (submittedQuotations.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This RFQ cannot be awarded without a submitted quotation.",
      });
    }

    const quotation = rfq.quotations.find(
      (item) =>
        item.manufacturer.toString() === manufacturerId
    );

    if (!quotation || quotation.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Only a manufacturer with a submitted quotation can be selected.",
      });
    }

    const awardTime = new Date();

    const now = new Date();
    const startOfTodayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const awardConditions = {
      _id: rfq._id,
      status: "Sent",
      $or: [
        { selectedManufacturer: null },
        { selectedManufacturer: { $exists: false } },
      ],
      $and: [
        {
          quotations: {
            $elemMatch: {
              manufacturer: manufacturerId,
              status: "Submitted",
            },
          },
        },
        {
          $or: [
            {
              quotations: {
                $not: {
                  $elemMatch: { status: "Pending" },
                },
              },
            },
            {
              quotationDeadline: { $lt: startOfTodayUtc },
            },
          ],
        },
      ],
    };

    const awardedRFQ = await RFQ.findOneAndUpdate(
      awardConditions,
      {
        $set: {
          selectedManufacturer: manufacturerId,
          awardedAt: awardTime,
          status: "Completed",
        },
      },
      { new: true, runValidators: true }
    );

    if (!awardedRFQ) {
      return res.status(409).json({
        success: false,
        message:
          "The RFQ could not be awarded because its status or supplier responses changed. Refresh and try again.",
      });
    }

    // Notify the selected manufacturer only after the award is saved.
    try {
      await Notification.create({
        recipientType: "Manufacturer",
        recipient: manufacturerId,
        type: "RFQ_AWARDED",
        title: "Congratulations! RFQ Awarded",
        message: `Your quotation for "${awardedRFQ.title}" has been selected. The buyer has awarded this RFQ to your company.`,
        relatedRFQ: awardedRFQ._id,
        relatedProject: awardedRFQ.project,
      });
    } catch (notificationError) {
      console.error(
        "RFQ award notification failed:",
        notificationError.message
      );
    }

    const populatedRFQ = await populateRFQ(
      RFQ.findById(awardedRFQ._id)
    );

    return res.json({
      success: true,
      message: "Supplier successfully selected for this RFQ.",
      rfq: populatedRFQ,
    });
  } catch (error) {
    console.error("Award RFQ error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not award this RFQ.",
    });
  }
});
module.exports = router;
