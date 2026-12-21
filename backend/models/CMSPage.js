const mongoose = require('mongoose');

const { Schema } = mongoose;

const textField = {
  type: String,
  trim: true,
  default: '',
};

const pageItemSchema = new Schema(
  {
    title: { ...textField, maxlength: 200 },
    description: { ...textField, maxlength: 3000 },
    label: { ...textField, maxlength: 150 },
    value: { ...textField, maxlength: 200 },
    href: { ...textField, maxlength: 300 },
    imageUrl: { ...textField, maxlength: 1000 },
    imageAlt: { ...textField, maxlength: 300 },
  },
  { _id: false }
);

const pageSectionSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        'text',
        'imageText',
        'featureGrid',
        'stats',
        'cta',
        'faq',
        'team',
        'testimonials',
        'media',
      ],
      required: true,
      default: 'text',
    },
    heading: { ...textField, maxlength: 250 },
    subheading: { ...textField, maxlength: 500 },
    body: { ...textField, maxlength: 10000 },
    imageUrl: { ...textField, maxlength: 1000 },
    imageAlt: { ...textField, maxlength: 300 },
    mediaUrl: { ...textField, maxlength: 1000 },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'none'],
      default: 'none',
    },
    buttonLabel: { ...textField, maxlength: 100 },
    buttonHref: { ...textField, maxlength: 300 },
    items: {
      type: [pageItemSchema],
      default: [],
      validate: {
        validator: (items) => items.length <= 30,
        message: 'A page section cannot contain more than 30 items.',
      },
    },
  },
  { _id: false }
);

const pageContentSchema = new Schema(
  {
    title: {
      ...textField,
      maxlength: 200,
    },
    summary: {
      ...textField,
      maxlength: 3000,
    },
    seoTitle: {
      ...textField,
      maxlength: 200,
    },
    seoDescription: {
      ...textField,
      maxlength: 500,
    },
    hero: {
      eyebrow: { ...textField, maxlength: 150 },
      heading: { ...textField, maxlength: 250 },
      subheading: { ...textField, maxlength: 3000 },
      imageUrl: { ...textField, maxlength: 1000 },
      imageAlt: { ...textField, maxlength: 300 },
      buttonLabel: { ...textField, maxlength: 100 },
      buttonHref: { ...textField, maxlength: 300 },
    },
    sections: {
      type: [pageSectionSchema],
      default: [],
      validate: {
        validator: (sections) => sections.length <= 30,
        message: 'A page cannot contain more than 30 sections.',
      },
    },
  },
  { _id: false }
);

const cmsPageSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    draftContent: {
      type: pageContentSchema,
      default: () => ({}),
    },
    publishedContent: {
      type: pageContentSchema,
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

module.exports = mongoose.model('CMSPage', cmsPageSchema);
