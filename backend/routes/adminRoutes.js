
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Manufacturer = require('../models/Manufacturer');
const cloudinary = require('../config/cloudinary');
const Notification = require('../models/Notification');
const adminAuth = require('../middleware/adminAuth');
const crypto = require('crypto');

const { rateLimit } = require('express-rate-limit');

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

const router = express.Router();

// POST: Administrator login
router.post('/login', adminLoginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

    if (!adminEmail || !adminPasswordHash || !process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Administrator authentication is not configured.',
      });
    }

    if (email.trim().toLowerCase() !== adminEmail.toLowerCase()) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const passwordIsValid = await bcrypt.compare(
      password,
      adminPasswordHash
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = jwt.sign(
      {
        email: adminEmail,
        role: 'admin',
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.status(200).json({
      success: true,
      message: 'Administrator login successful.',
      token,
      admin: {
        email: adminEmail,
        role: 'admin',
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Administrator login failed.',
    });
  }
});

// GET: View manufacturers awaiting verification
router.get('/manufacturers/pending', adminAuth, async (req, res) => {
  try {
    const manufacturers = await Manufacturer.find({
        verificationStatus: {
            $in: ['Under Review', 'Unverified'],
        },
    }).select('-verificationDocuments.publicId');

    res.status(200).json({
      success: true,
      count: manufacturers.length,
      manufacturers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve pending manufacturers.',
    });
  }
});

// GET: Securely access a manufacturer's verification document
router.get(
  '/manufacturers/:id/verification-documents/:documentIndex',
  adminAuth,
  async (req, res) => {
    try {
      const { id, documentIndex } = req.params;

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manufacturer ID.',
        });
      }

      const index = Number(documentIndex);

      if (!Number.isInteger(index) || index < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification document index.',
        });
      }

      const manufacturer = await Manufacturer.findById(id);

      if (!manufacturer) {
        return res.status(404).json({
          success: false,
          message: 'Manufacturer not found.',
        });
      }

      const document = manufacturer.verificationDocuments[index];

      if (!document || !document.publicId || !document.format) {
        return res.status(404).json({
          success: false,
          message: 'Verification document not found.',
        });
      }

      if (document.resourceType !== 'raw') {
        return res.status(400).json({
          success: false,
          message: 'Unsupported verification document type.',
        });
      }

      const url = cloudinary.utils.private_download_url(
        document.publicId,
        document.format,
        {
          resource_type: 'raw',
          type: 'private',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        }
      );

      return res.status(200).json({
        success: true,
        url,
        expiresInSeconds: 3600,
      });
    } catch (error) {
      console.error('Verification document access error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to generate verification document access.',
      });
    }
  }
);

// PATCH: Review an individual manufacturing capability evidence document
router.patch(
  '/manufacturers/:id/verification-documents/:documentIndex/review',
  adminAuth,
  async (req, res) => {
    try {
      const { decision, reviewNotes } = req.body;
      const { id, documentIndex } = req.params;

      if (!['Verified', 'Rejected'].includes(decision)) {
        return res.status(400).json({
          success: false,
          message: 'Decision must be Verified or Rejected.',
        });
      }

      if (decision === 'Rejected' && !reviewNotes?.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Review notes are required when rejecting capability evidence.',
        });
      }

      if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manufacturer ID.',
        });
      }

      const index = Number(documentIndex);

      if (!Number.isInteger(index) || index < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification document index.',
        });
      }

      const manufacturer = await Manufacturer.findById(id);

      if (!manufacturer) {
        return res.status(404).json({
          success: false,
          message: 'Manufacturer not found.',
        });
      }

      const document = manufacturer.verificationDocuments[index];

      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Verification document not found.',
        });
      }

      if (
        document.documentType !== 'Manufacturing Capability Evidence' ||
        !document.capabilityType ||
        !document.capabilityValue
      ) {
        return res.status(400).json({
          success: false,
          message: 'This document is not associated with a valid capability claim.',
        });
      }

      document.reviewStatus = decision;
      document.reviewedBy = req.admin.email;
      document.reviewedAt = new Date();
      document.reviewNotes = reviewNotes?.trim() || '';

      await manufacturer.save();

      return res.status(200).json({
        success: true,
        message: `Capability evidence ${decision.toLowerCase()} successfully.`,
        document: {
          documentType: document.documentType,
          capabilityType: document.capabilityType,
          capabilityValue: document.capabilityValue,
          reviewStatus: document.reviewStatus,
          reviewedBy: document.reviewedBy,
          reviewedAt: document.reviewedAt,
          reviewNotes: document.reviewNotes,
        },
      });
    } catch (error) {
      console.error('Capability evidence review failed:', error);

      return res.status(500).json({
        success: false,
        message: 'Capability evidence review failed.',
      });
    }
  }
);

// GET: View verified manufacturers who have not activated their accounts
router.get('/manufacturers/awaiting-activation', adminAuth, async (req, res) => {
  try {
    const manufacturers = await Manufacturer.find({
      verificationStatus: 'Verified',
      passwordHash: { $exists: false },
    }).select('-verificationDocuments.publicId');

    res.status(200).json({
      success: true,
      count: manufacturers.length,
      manufacturers,
    });
  } catch (error) {
    console.error('Awaiting activation retrieval error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to retrieve manufacturers awaiting activation.',
    });
  }
});

// PATCH: Approve or reject a manufacturer
router.patch('/manufacturers/:id/review', adminAuth, async (req, res) => {
  try {
    const { decision, reviewNotes, rejectionReason } = req.body;

    if (!['Verified', 'Rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be Verified or Rejected.',
      });
    }

    if (decision === 'Rejected' && !rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required.',
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid manufacturer ID.',
      });
    }

    const manufacturer = await Manufacturer.findById(req.params.id).select('+passwordHash');

    if (!manufacturer) {
      return res.status(404).json({
        success: false,
        message: 'Manufacturer not found.',
      });
    }

    const canReviewPendingManufacturer = [
      'Under Review',
      'Unverified',
    ].includes(manufacturer.verificationStatus);

    const canRevokeVerifiedManufacturer =
      decision === 'Rejected' &&
      manufacturer.verificationStatus === 'Verified';

    if (
      !canReviewPendingManufacturer &&
      !canRevokeVerifiedManufacturer
    ) {
      return res.status(400).json({
        success: false,
        message: 'This manufacturer cannot be reviewed in its current verification state.',
      });
    }

    manufacturer.verificationStatus = decision;
    manufacturer.reviewedBy = req.admin.email;
    manufacturer.reviewedAt = new Date();
    manufacturer.reviewNotes = reviewNotes?.trim() || '';
    manufacturer.rejectionReason =
      decision === 'Rejected' ? rejectionReason.trim() : '';

    await manufacturer.save();

        // Notify manufacturer about the admin's review decision.
    try {
      await Notification.create({
        recipientType: "Manufacturer",
        recipient: manufacturer._id,
        type:
          decision === "Verified"
            ? "MANUFACTURER_APPROVED"
            : "MANUFACTURER_REJECTED",
        title:
          decision === "Verified"
            ? "Manufacturer Account Approved"
            : "Manufacturer Application Rejected",
        message:
          decision === "Verified"
            ? "Your manufacturer account has been approved. You can now access verified manufacturer opportunities."
            : `Your manufacturer application was rejected. Reason: ${rejectionReason.trim()}`,
      });
    } catch (notificationError) {
      console.error(
        "Manufacturer review notification failed:",
        notificationError.message
      );
    }

    res.status(200).json({
      success: true,
      message: `Manufacturer ${decision.toLowerCase()} successfully.`,
      manufacturer: {
        id: manufacturer._id,
        companyName: manufacturer.companyName,
        verificationStatus: manufacturer.verificationStatus,
        reviewedBy: manufacturer.reviewedBy,
        reviewedAt: manufacturer.reviewedAt,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Manufacturer review failed.',
    });
  }
});

// POST: Generate a one-time manufacturer activation token
router.post(
  '/manufacturers/:id/activation-token',
  adminAuth,
  async (req, res) => {
    try {

      if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid manufacturer ID.',
          });
        }
      const manufacturer = await Manufacturer.findById(req.params.id);

      if (!manufacturer) {
        return res.status(404).json({
          success: false,
          message: 'Manufacturer not found.',
        });
      }

      if (manufacturer.verificationStatus !== 'Verified') {
        return res.status(403).json({
          success: false,
          message: 'Only verified manufacturers can activate accounts.',
        });
      }

      if (manufacturer.passwordHash) {
        return res.status(400).json({
          success: false,
          message: 'Manufacturer account is already activated.',
        });
      }

      const activationToken = crypto.randomBytes(32).toString('hex');

      manufacturer.activationTokenHash = crypto
        .createHash('sha256')
        .update(activationToken)
        .digest('hex');

      manufacturer.activationExpiresAt = new Date(
        Date.now() + 30 * 60 * 1000
      );

      await manufacturer.save();

      res.status(200).json({
        success: true,
        message: 'Activation token generated. Share it securely with the manufacturer.',
        activationToken,
        expiresInMinutes: 30,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate activation token.',
      });
    }
  }
);

module.exports = router;
