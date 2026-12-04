

const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});
const multer = require('multer');
const path = require('path');
const cloudinary = require('../config/cloudinary');

const Manufacturer = require('../models/Manufacturer');
const Project = require('../models/Project');
const customerAuth = require('../middleware/customerAuth');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const {
  createResetToken,
  sendPasswordResetEmail,
} = require('../services/passwordReset');
const {
  analyzeManufacturerMatches,
} = require('../services/manufacturerMatching');
const {
  canonicalCountryName,
  getCountryRegions,
} = require('../services/manufacturerGeography');

const evidenceStorage = multer.memoryStorage();

const evidenceFileTypes = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const evidenceUpload = multer({
  storage: evidenceStorage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 4,
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const expectedMimeType = evidenceFileTypes[extension];

    if (!expectedMimeType || file.mimetype !== expectedMimeType) {
      return callback(
        new Error('Only PDF, JPG, JPEG and PNG evidence files are allowed.')
      );
    }

    callback(null, true);
  },
});

const evidenceFields = [
  { name: 'companyRegistration', maxCount: 1 },
  { name: 'businessLicense', maxCount: 1 },
  { name: 'capabilityEvidence', maxCount: 1 },
  { name: 'otherEvidence', maxCount: 1 },
];

const evidenceDocumentTypes = {
  companyRegistration: 'Company Registration',
  businessLicense: 'Business License',
  capabilityEvidence: 'Manufacturing Capability Evidence',
  otherEvidence: 'Other',
};

function parseManufacturerArray(value) {
  if (Array.isArray(value)) return value;

  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
}

function uploadEvidenceToCloudinary(file) {
  return new Promise((resolve, reject) => {
    const publicId = `gmm/manufacturer-evidence/${crypto.randomUUID()}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        type: 'private',
        public_id: publicId,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
}


// POST: Manufacturer login
router.post('/login', async (req, res) => {
  try {
    const { contactEmail, password } = req.body;

    if (!contactEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const manufacturer = await Manufacturer.findOne({
      contactEmail: contactEmail.trim().toLowerCase(),
      verificationStatus: 'Verified',
      passwordHash: { $exists: true, $ne: null },
    }).select('+passwordHash');

    if (!manufacturer || !manufacturer.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or supplier account not yet activated.',
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      manufacturer.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    if (manufacturer.verificationStatus !== 'Verified') {
      return res.status(403).json({
        success: false,
        message: 'Your manufacturer account must be verified before accessing RFQs.',
      });
    }

    const token = jwt.sign(
      {
        manufacturerId: manufacturer._id,
        role: 'manufacturer',
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      success: true,
      message: 'Manufacturer login successful.',
      token,
      manufacturer: {
        id: manufacturer._id,
        companyName: manufacturer.companyName,
        contactEmail: manufacturer.contactEmail,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Manufacturer login failed.',
    });
  }
});

// POST: Activate manufacturer account
router.post('/activate', async (req, res) => {
  try {
    const { contactEmail, activationToken, password } = req.body;

    if (!contactEmail || !activationToken || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email, activation token and password are required.',
      });
    }

    if (typeof password !== 'string' || password.length < 12) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 12 characters.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(activationToken)
      .digest('hex');

    const manufacturer = await Manufacturer.findOne({
      contactEmail: contactEmail.trim().toLowerCase(),
      verificationStatus: 'Verified',
      activationTokenHash: tokenHash,
      activationExpiresAt: { $gt: new Date() },
    }).select('+activationTokenHash +activationExpiresAt +passwordHash');

    if (!manufacturer) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired activation details.',
      });
    }

    if (manufacturer.passwordHash) {
      return res.status(400).json({
        success: false,
        message: 'Account is already activated.',
      });
    }

    manufacturer.passwordHash = await bcrypt.hash(password, 12);
    manufacturer.activationTokenHash = undefined;
    manufacturer.activationExpiresAt = undefined;

    await manufacturer.save();

    res.status(200).json({
      success: true,
      message: 'Manufacturer account activated. You can now log in.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Account activation failed.',
    });
  }
});

// GET: View verified manufacturers (public access)
router.get("/", async (req, res) => {
  try {
    const manufacturers = await Manufacturer.find({
      verificationStatus: 'Verified',
    })
      .select(
        '-verificationDocuments ' +
        '-verificationSubmittedAt ' +
        '-reviewedBy ' +
        '-reviewedAt ' +
        '-reviewNotes ' +
        '-rejectionReason ' +
        '-contactEmail'
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: manufacturers.length,
      manufacturers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve manufacturers',
    });
  }
});

// GET: Match a project with suitable manufacturers
router.get('/match/:projectId', customerAuth, async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!/^[0-9a-fA-F]{24}$/.test(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      customer: req.customer.customerId,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    if (project.specificationStatus !== 'Confirmed') {
      return res.status(409).json({
        success: false,
        code: 'SPECIFICATIONS_NOT_CONFIRMED',
        message: 'Please review and confirm your product specifications before requesting manufacturer matches.',
      });
    }

    const manufacturers = await Manufacturer.find({
      verificationStatus: 'Verified',
    });

    const analysis = analyzeManufacturerMatches(
      project,
      manufacturers
    );

    const { incompatible } = analysis;
    const preferredCountry = canonicalCountryName(project.preferredCountry);
    const preferredRegion = String(project.preferredRegion || '').trim();

    // Country takes precedence when both preferences are supplied.
    const locationPreferenceActive = Boolean(
      preferredCountry || preferredRegion
    );

    const locationExcluded = [];
    const matches = analysis.matches.filter((match) => {
      if (preferredCountry) {
        const matchesCountry =
          canonicalCountryName(match.country) === preferredCountry;

        if (!matchesCountry) {
          locationExcluded.push({
            ...match,
            locationExclusionReason:
              'Outside the preferred manufacturing country',
          });
        }

        return matchesCountry;
      }

      if (preferredRegion) {
        const manufacturerRegions = getCountryRegions(match.country);
        const matchesRegion = manufacturerRegions.includes(preferredRegion);

        if (!matchesRegion) {
          locationExcluded.push({
            ...match,
            locationExclusionReason: manufacturerRegions.length
              ? 'Outside the preferred manufacturing region'
              : 'Manufacturer country could not be confidently classified',
          });
        }

        return matchesRegion;
      }

      return true;
    });

    res.status(200).json({
      success: true,
      project: {
        id: project._id,
        productName: project.productName,
        productCategory: project.productCategory,
        productCategories: Array.isArray(project.productCategories) &&
          project.productCategories.length
            ? project.productCategories
            : project.productCategory
              ? [project.productCategory]
              : [],
        quantity: project.quantity,
        material: project.material,
        process: project.process,
        preferredRegion: project.preferredRegion || '',
        preferredCountry: project.preferredCountry || '',
        dimensions: project.dimensions,
        technicalRequirements: project.technicalRequirements,
        specificationStatus: project.specificationStatus,
      },
      count: matches.length,
      matches,
      locationPreference: {
        preferredRegion: project.preferredRegion || '',
        preferredCountry: project.preferredCountry || '',
        active: locationPreferenceActive,
        countryTakesPrecedence: Boolean(preferredCountry),
      },
      locationExcludedCount: locationExcluded.length,
      locationExcluded,
      technicallyCompatibleCount: analysis.matches.length,
      incompatibleCount: incompatible.length,
      incompatible,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to match manufacturers',
      error: error.message,
    });
  }
});

// POST: Register a manufacturer with supporting verification evidence
router.post(
  '/',
  (req, res, next) => {
    evidenceUpload.fields(evidenceFields)(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      next();
    });
  },
  async (req, res) => {
    const uploadedDocuments = [];

    try {
      const {
        companyName,
        country,
        city,
        website,
        contactEmail,
        minimumOrderQuantity,
        smallOrderResponsiveness,
        notes,
        capabilityType,
        capabilityValue,
      } = req.body;

      if (!companyName?.trim() || !country?.trim() || !contactEmail?.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Company name, country and contact email are required.',
        });
      }

      const files = Object.entries(req.files || {}).flatMap(
        ([fieldName, fieldFiles]) =>
          fieldFiles.map((file) => ({ fieldName, file }))
      );

      if (files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Upload at least one supporting verification document.',
        });
      }

      const hasCapabilityEvidence = files.some(
        ({ fieldName }) => fieldName === 'capabilityEvidence'
      );

      const allowedCapabilityTypes = [
        'Material Grade',
        'Manufacturing Process',
        'Application Experience',
        'Packaging Capability',
        'Supported Market',
      ];

      if (hasCapabilityEvidence) {
        if (
          !allowedCapabilityTypes.includes(capabilityType) ||
          !capabilityValue?.trim()
        ) {
          return res.status(400).json({
            success: false,
            message:
              'Capability evidence requires a valid capability type and specific capability value.',
          });
        }
      } else if (capabilityType || capabilityValue?.trim()) {
        return res.status(400).json({
          success: false,
          message:
            'Upload the Manufacturing Capability Evidence document to submit capability evidence details.',
        });
      }

      let parsedMOQ;

      if (minimumOrderQuantity !== undefined && minimumOrderQuantity !== '') {
        parsedMOQ = Number(minimumOrderQuantity);

        if (!Number.isFinite(parsedMOQ) || parsedMOQ < 1) {
          return res.status(400).json({
            success: false,
            message: 'Minimum order quantity must be at least 1.',
          });
        }
      }

      const verificationDocuments = [];

      for (const { fieldName, file } of files) {
        const result = await uploadEvidenceToCloudinary(file);

        uploadedDocuments.push({
          publicId: result.public_id,
          resourceType: 'raw',
        });

        verificationDocuments.push({
          documentType: evidenceDocumentTypes[fieldName],
          ...(fieldName === 'capabilityEvidence'
            ? {
                capabilityType,
                capabilityValue: capabilityValue.trim(),
                reviewStatus: 'Pending',
              }
            : {
                reviewStatus: 'Not Applicable',
              }),
          originalFilename: file.originalname,
          publicId: result.public_id,
          resourceType: 'raw',
          format: path.extname(file.originalname).slice(1).toLowerCase(),
          uploadedAt: new Date(),
        });
      }

      const manufacturer = await Manufacturer.create({
        companyName: companyName.trim(),
        country: country.trim(),
        city: city?.trim() || '',
        website: website?.trim() || '',
        contactEmail: contactEmail.trim().toLowerCase(),
        capabilities: parseManufacturerArray(req.body.capabilities),
        manufacturingProcesses: parseManufacturerArray(
          req.body.manufacturingProcesses
        ),
        materials: parseManufacturerArray(req.body.materials),
        productCategories: parseManufacturerArray(req.body.productCategories),
        materialGrades: parseManufacturerArray(req.body.materialGrades),
        applicationExperience: parseManufacturerArray(req.body.applicationExperience),
        packagingCapabilities: parseManufacturerArray(req.body.packagingCapabilities),
        supportedMarkets: parseManufacturerArray(req.body.supportedMarkets),
        minimumOrderQuantity: parsedMOQ,
        smallOrderResponsiveness: smallOrderResponsiveness || 'Unknown',
        notes: notes?.trim() || '',
        verificationDocuments,
        verificationSubmittedAt: new Date(),
        verificationStatus: 'Under Review',
      });

      res.status(201).json({
        success: true,
        message: 'Manufacturer registered and evidence submitted for review.',
        manufacturer: {
          id: manufacturer._id,
          companyName: manufacturer.companyName,
          verificationStatus: manufacturer.verificationStatus,
          verificationDocuments: manufacturer.verificationDocuments.map(
            (document) => ({
              documentType: document.documentType,
              capabilityType: document.capabilityType,
              capabilityValue: document.capabilityValue,
              reviewStatus: document.reviewStatus,
              originalFilename: document.originalFilename,
              uploadedAt: document.uploadedAt,
            })
          ),
        },
      });
    } catch (error) {
      console.error('Manufacturer registration error:', error);

      await Promise.all(
        uploadedDocuments.map((document) =>
          cloudinary.uploader.destroy(document.publicId, {
            resource_type: document.resourceType,
            type: 'private',
          }).catch((cleanupError) => {
            console.error('Evidence cleanup failed:', cleanupError.message);
          })
        )
      );

      res.status(400).json({
        success: false,
        message: 'Failed to register manufacturer.',
        error: error.message,
      });
    }
  }
);


// Request a manufacturer password reset
router.post('/forgot-password', passwordResetLimiter, async (req, res) => {
  const genericMessage =
    'If an eligible account exists for that email, password reset instructions will be sent.';

  try {
    const contactEmail = String(req.body.email || '').trim().toLowerCase();

    if (!contactEmail) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    const manufacturer = await Manufacturer.findOne({
      contactEmail,
      verificationStatus: 'Verified',
      passwordHash: { $exists: true, $ne: null },
    });

    if (manufacturer) {
      const { token, tokenHash } = createResetToken();

      manufacturer.resetTokenHash = tokenHash;
      manufacturer.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await manufacturer.save();

      try {
        await sendPasswordResetEmail({
          to: manufacturer.contactEmail,
          token,
          accountType: 'supplier',
        });
      } catch (emailError) {
        manufacturer.resetTokenHash = undefined;
        manufacturer.resetTokenExpiresAt = undefined;
        await manufacturer.save();

        console.error('Manufacturer password reset email failed:', emailError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error('Manufacturer password reset request failed:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to process your request right now. Please try again later.',
    });
  }
});

// Complete a manufacturer password reset
router.post('/reset-password', passwordResetLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;

    if (
      typeof token !== 'string' ||
      typeof password !== 'string' ||
      password.length < 12
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid reset token and password of at least 12 characters are required.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const passwordHash = await bcrypt.hash(password, 12);

    const manufacturer = await Manufacturer.findOneAndUpdate(
      {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
        verificationStatus: 'Verified',
      },
      {
        $set: { passwordHash },
        $unset: {
          resetTokenHash: 1,
          resetTokenExpiresAt: 1,
        },
      },
      { new: true }
    );

    if (!manufacturer) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid, expired, or already used.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now sign in.',
    });
  } catch (error) {
    console.error('Manufacturer password reset failed:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Password reset failed. Please try again.',
    });
  }
});

module.exports = router;
