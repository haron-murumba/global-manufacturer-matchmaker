const mongoose = require('mongoose');

const textField = {
  type: String,
  trim: true,
  default: '',
  maxlength: 3000,
};

const itemSchema = new mongoose.Schema(
  {
    number: { type: String, trim: true, maxlength: 10, default: '' },
    title: { ...textField, maxlength: 200 },
    description: textField,
    note: { ...textField, maxlength: 500 },
    label: { ...textField, maxlength: 150 },
    href: { ...textField, maxlength: 300 },
    question: { ...textField, maxlength: 300 },
    answer: textField,
  },
  { _id: false }
);

const homepageContentSchema = new mongoose.Schema(
  {
    navigation: {
      items: { type: [itemSchema], default: [] },
    },

    hero: {
      eyebrow: { ...textField, maxlength: 150 },
      titleLine1: { ...textField, maxlength: 150 },
      titleLine2: { ...textField, maxlength: 150 },
      description: textField,
      primaryCtaLabel: { ...textField, maxlength: 100 },
      primaryCtaHref: { ...textField, maxlength: 300 },
      secondaryCtaLabel: { ...textField, maxlength: 100 },
      secondaryCtaHref: { ...textField, maxlength: 300 },
      trustIndicators: { type: [itemSchema], default: [] },
    },

    accountTypes: {
      heading: { ...textField, maxlength: 200 },
      subtitle: textField,
      items: { type: [itemSchema], default: [] },
    },

    howItWorks: {
      heading: { ...textField, maxlength: 200 },
      subtitle: textField,
      items: { type: [itemSchema], default: [] },
    },

    benefits: {
      heading: { ...textField, maxlength: 200 },
      subtitle: textField,
      items: { type: [itemSchema], default: [] },
    },

    capabilities: {
      heading: { ...textField, maxlength: 200 },
      subtitle: textField,
      items: { type: [itemSchema], default: [] },
    },

    sourcing: {
      eyebrow: { ...textField, maxlength: 150 },
      heading: { ...textField, maxlength: 250 },
      description: textField,
      buttonLabel: { ...textField, maxlength: 100 },
      buttonHref: { ...textField, maxlength: 300 },
      facts: { type: [itemSchema], default: [] },
    },

    businessModel: {
      label: { ...textField, maxlength: 150 },
      heading: { ...textField, maxlength: 250 },
      description: textField,
    },

    faqs: {
      heading: { ...textField, maxlength: 200 },
      subtitle: textField,
      items: { type: [itemSchema], default: [] },
    },

    cta: {
      heading: { ...textField, maxlength: 250 },
      description: textField,
      buttonLabel: { ...textField, maxlength: 100 },
      buttonHref: { ...textField, maxlength: 300 },
    },

    footer: {
      copyrightText: { ...textField, maxlength: 250 },
      links: { type: [itemSchema], default: [] },
    },
  },
  { _id: false }
);

const homePageContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'homepage',
      immutable: true,
    },

    draftContent: {
      type: homepageContentSchema,
      default: () => ({}),
    },

    publishedContent: {
      type: homepageContentSchema,
      default: null,
    },

    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft',
    },

    updatedBy: {
      type: String,
      default: '',
      maxlength: 254,
    },

    publishedBy: {
      type: String,
      default: '',
      maxlength: 254,
    },

    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HomePageContent', homePageContentSchema);
