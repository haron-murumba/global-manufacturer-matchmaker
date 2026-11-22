
const mongoose = require('mongoose');

const verificationDocumentSchema = new mongoose.Schema(
  {
    documentType: {
      type: String,
      enum: [
        'Company Registration',
        'Business License',
        'Manufacturing Capability Evidence',
        'Other',
      ],
      required: true,
    },

    capabilityType: {
      type: String,
      enum: [
        'Material Grade',
        'Manufacturing Process',
        'Application Experience',
        'Packaging Capability',
        'Supported Market',
      ],
    },

    capabilityValue: {
      type: String,
      trim: true,
    },

    reviewStatus: {
      type: String,
      enum: ['Not Applicable', 'Pending', 'Verified', 'Rejected'],
      default: 'Not Applicable',
    },

    reviewedBy: {
      type: String,
      trim: true,
    },

    reviewedAt: {
      type: Date,
    },

    reviewNotes: {
      type: String,
      trim: true,
    },

    originalFilename: {
      type: String,
      required: true,
    },

    publicId: {
      type: String,
      required: true,
    },

    resourceType: {
      type: String,
      default: 'raw',
    },

    format: {
      type: String,
    },

    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const manufacturerSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    country: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      trim: true,
    },

    website: {
      type: String,
      trim: true,
    },

    contactEmail: {
      type: String,
      trim: true,
    },

    passwordHash: {
      type: String,
      select: false,
    },

    resetTokenHash: {
      type: String,
      select: false,
    },

    resetTokenExpiresAt: {
      type: Date,
      select: false,
    },

    activationTokenHash: {
      type: String,
      select: false,
    },

    activationExpiresAt: {
      type: Date,
      select: false,
    },

    capabilities: [{ type: String }],

    manufacturingProcesses: [{ type: String }],

    materials: [{ type: String }],

    productCategories: [{ type: String }],

    // Additional manufacturer capabilities (initially self-reported)
    materialGrades: [{ type: String }],

    applicationExperience: [{ type: String }],

    packagingCapabilities: [{ type: String }],

    supportedMarkets: [{ type: String }],

    minimumOrderQuantity: {
      type: Number,
      min: 1,
    },

    smallOrderResponsiveness: {
      type: String,
      enum: ['Yes', 'No', 'Unknown'],
      default: 'Unknown',
    },

    verificationStatus: {
      type: String,
      enum: ['Unverified', 'Under Review', 'Verified', 'Rejected'],
      default: 'Unverified',
    },

    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },

    verificationSubmittedAt: {
      type: Date,
    },

    reviewedBy: {
      type: String,
      trim: true,
    },

    reviewedAt: {
      type: Date,
    },

    reviewNotes: {
      type: String,
      trim: true,
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Manufacturer', manufacturerSchema);
