const mongoose = require('mongoose');

const { Schema } = mongoose;

const textField = {
  type: String,
  trim: true,
  default: '',
};

const articleContentSchema = new Schema(
  {
    title: {
      ...textField,
      required: true,
      maxlength: 200,
    },
    category: {
      ...textField,
      maxlength: 100,
    },
    tags: {
      type: [{ type: String, trim: true, maxlength: 50 }],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 20,
        message: 'An article cannot have more than 20 tags.',
      },
    },
    summary: {
      ...textField,
      maxlength: 3000,
    },
    body: {
      ...textField,
      maxlength: 50000,
    },
    featuredImageUrl: {
      ...textField,
      maxlength: 1000,
    },
    featuredImageAlt: {
      ...textField,
      maxlength: 300,
    },
    seoTitle: {
      ...textField,
      maxlength: 200,
    },
    seoDescription: {
      ...textField,
      maxlength: 500,
    },
  },
  { _id: false }
);

const blogPostSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    draftContent: {
      type: articleContentSchema,
      default: () => ({}),
    },
    publishedContent: {
      type: articleContentSchema,
      default: null,
    },
    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft',
    },
    createdBy: {
      type: String,
      default: '',
      maxlength: 254,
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

module.exports = mongoose.model('BlogPost', blogPostSchema);
