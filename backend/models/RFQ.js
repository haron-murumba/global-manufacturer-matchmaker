const mongoose = require("mongoose");

const verificationEvidenceSnapshotSchema = new mongoose.Schema(
  {
    documentType: String,
    capabilityType: String,
    capabilityValue: String,
    reviewStatus: String,
    uploadedAt: Date,
    reviewedAt: Date,
  },
  { _id: false }
);

const verificationSnapshotSchema = new mongoose.Schema(
  {
    capturedAt: { type: Date, default: Date.now },
    companyName: String,
    country: String,
    verificationStatus: String,
    verificationSubmittedAt: Date,
    reviewedAt: Date,
    evidence: [verificationEvidenceSnapshotSchema],
  },
  { _id: false }
);

const supplierQuotationSchema = new mongoose.Schema(
  {
    manufacturer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Manufacturer",
      required: true,
    },
    verificationSnapshot: {
      type: verificationSnapshotSchema,
      default: undefined,
    },
    status: {
      type: String,
      enum: ["Pending", "Submitted", "Declined"],
      default: "Pending",
    },
    unitPrice: {
      type: Number,
      min: 0,
    },
    totalPrice: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      enum: ["USD", "EUR", "GBP", "KES", "CNY"],
      default: "USD",
      uppercase: true,
      trim: true,
    },
    leadTime: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    paymentTerms: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    submittedAt: {
      type: Date,
    },
    respondedAt: {
      type: Date,
    },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Manufacturer",
    },
  },
  { timestamps: true }
);

const rfqSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      enum: ["USD", "EUR", "GBP", "KES", "CNY"],
      default: "USD",
      uppercase: true,
      trim: true,
    },
    material: String,
    process: String,

    // Project specifications captured when this RFQ is created.
    projectDimensionsSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    projectTechnicalRequirementsSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // Product requirements copied from the confirmed customer project.
    intendedUse: {
      type: String,
      trim: true,
      default: "",
    },
    materialGrade: {
      type: String,
      trim: true,
      default: "",
    },
    packagingRequirements: {
      type: String,
      trim: true,
      default: "",
    },
    targetMarket: {
      type: String,
      trim: true,
      default: "",
    },
    deliveryLocation: {
      type: String,
      trim: true,
      default: "",
    },
    requiredDeliveryDate: {
      type: Date,
      default: null,
    },

    supplierDisclosureConsent: {
      granted: { type: Boolean, default: false },
      disclosureVersion: { type: String, trim: true, default: "" },
      grantedAt: { type: Date, default: null },
      customerId: { type: mongoose.Schema.Types.ObjectId, default: null },
      manufacturerIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Manufacturer",
      }],
    },
    deliveryDeadline: Date,
    quotationDeadline: Date,
    specifications: String,
    status: {
      type: String,
      enum: ["Draft", "Sent", "Completed", "Cancelled"],
      default: "Draft",
    },
    quotations: [supplierQuotationSchema],
    selectedManufacturer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Manufacturer",
      default: null,
    },
    awardedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Only one active sourcing round per project.
// Completed and Cancelled RFQs do not prevent a new round.
rfqSchema.index(
  { project: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Draft", "Sent"] },
    },
    name: "one_active_rfq_per_project",
  }
);

module.exports = mongoose.model("RFQ", rfqSchema);
