const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { Resend } = require('resend');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many messages. Please try again in 15 minutes.',
  },
});

// Server-controlled routing: never accept recipient addresses from visitors.
const departmentRecipients = {
  'contact-us': {
    email: 'care@gmmglobal.cv',
    label: 'Contact Us',
  },
  careers: {
    email: 'hr@gmmglobal.cv',
    label: 'Careers',
  },
  'clients-partners': {
    email: 'marketing@gmmglobal.cv',
    label: 'Clients & Partners',
  },
  feedback: {
    email: 'feedback@gmmglobal.cv',
    label: 'Feedback',
  },
  'it-support': {
    email: 'it@gmmglobal.cv',
    label: 'IT Support',
  },
};

router.post('/', contactLimiter, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();
    const pageSlug = String(req.body.pageSlug || 'contact-us').trim();

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required fields.',
      });
    }

    if (
      name.length > 120 ||
      email.length > 254 ||
      subject.length > 200 ||
      message.length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: 'One or more fields exceed the allowed length.',
      });
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const department = departmentRecipients[pageSlug];

    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'This enquiry form is not configured.',
      });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!adminEmail || !apiKey || !fromEmail) {
      console.error('Contact form email configuration is incomplete.');

      return res.status(503).json({
        success: false,
        message: 'The contact service is temporarily unavailable.',
      });
    }

    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [department.email, adminEmail],
      replyTo: email,
      subject: `GMM ${department.label}: ${subject}`,
      text: [
        `New message submitted through the GMM ${department.label} page.`,
        '',
        `Department: ${department.label}`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Subject: ${subject}`,
        '',
        'Message:',
        message,
      ].join('\n'),
    });

    if (error) {
      console.error('Contact email delivery failed:', error.message);

      return res.status(502).json({
        success: false,
        message: 'Your message could not be sent. Please try again later.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Your message has been sent successfully.',
    });
  } catch (error) {
    console.error('Contact form submission failed:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    });
  }
});

module.exports = router;
