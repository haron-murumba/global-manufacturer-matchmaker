const express = require('express');
const CMSPage = require('../models/CMSPage');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();

const MAX_CONTENT_BYTES = 150000;

const itemFields = {
  title: 200,
  description: 3000,
  label: 150,
  value: 200,
  href: 300,
  imageUrl: 1000,
  imageAlt: 300,
};

const sectionFields = {
  heading: 250,
  subheading: 500,
  body: 10000,
  imageUrl: 1000,
  imageAlt: 300,
  mediaUrl: 1000,
  buttonLabel: 100,
  buttonHref: 300,
};

const heroFields = {
  eyebrow: 150,
  heading: 250,
  subheading: 3000,
  imageUrl: 1000,
  imageAlt: 300,
  buttonLabel: 100,
  buttonHref: 300,
};

const contentFields = {
  title: 200,
  summary: 3000,
  seoTitle: 200,
  seoDescription: 500,
};

const sectionTypes = new Set([
  'text',
  'imageText',
  'featureGrid',
  'stats',
  'cta',
  'faq',
  'team',
  'testimonials',
  'media',
]);

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isSafeLink(value) {
  if (!value) return true;

  if (/^#[A-Za-z][A-Za-z0-9_-]*$/.test(value)) {
    return true;
  }

  if (
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !/[\\\s\u0000-\u001f]/.test(value)
  ) {
    return true;
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

function validateFields(value, allowed, path) {
  if (!isPlainObject(value)) {
    return `${path} must be an object.`;
  }

  for (const [key, child] of Object.entries(value)) {
    if (!Object.prototype.hasOwnProperty.call(allowed, key)) {
      return `Unexpected field: ${path}.${key}.`;
    }

    if (typeof child !== 'string') {
      return `${path}.${key} must be text.`;
    }

    if (child.length > allowed[key]) {
      return `${path}.${key} exceeds the ${allowed[key]}-character limit.`;
    }

    if (
      (key === 'href' || key.endsWith('Href')) &&
      !isSafeLink(child.trim())
    ) {
      return `Invalid link destination in ${path}.${key}.`;
    }

    if (
      (key === 'imageUrl' || key === 'mediaUrl') &&
      child.trim() &&
      !isSafeLink(child.trim())
    ) {
      return `Invalid media URL in ${path}.${key}. Use a site path or HTTPS URL.`;
    }
  }

  return null;
}

function validatePageContent(content) {
  if (!isPlainObject(content)) {
    return 'Page content must be an object.';
  }

  let serialized;

  try {
    serialized = JSON.stringify(content);
  } catch {
    return 'Page content could not be processed.';
  }

  if (Buffer.byteLength(serialized, 'utf8') > MAX_CONTENT_BYTES) {
    return 'Page content is too large.';
  }

  const allowedTopFields = new Set([
    ...Object.keys(contentFields),
    'hero',
    'sections',
  ]);

  const unknownTopField = Object.keys(content).find(
    (key) => !allowedTopFields.has(key)
  );

  if (unknownTopField) {
    return `Unexpected field: content.${unknownTopField}.`;
  }

  const scalarContent = Object.fromEntries(
    Object.entries(content).filter(
      ([key]) => key !== 'hero' && key !== 'sections'
    )
  );

  const topError = validateFields(scalarContent, contentFields, 'content');
  if (topError) return topError;

  if (Object.prototype.hasOwnProperty.call(content, 'hero')) {
    const heroError = validateFields(content.hero, heroFields, 'hero');
    if (heroError) return heroError;
  }

  if (Object.prototype.hasOwnProperty.call(content, 'sections')) {
    if (!Array.isArray(content.sections)) {
      return 'sections must be a list.';
    }

    if (content.sections.length > 30) {
      return 'A page cannot contain more than 30 sections.';
    }

    for (let index = 0; index < content.sections.length; index += 1) {
      const section = content.sections[index];
      const path = `sections[${index}]`;

      if (!isPlainObject(section)) {
        return `${path} must be an object.`;
      }

      const allowed = {
        type: 30,
        ...sectionFields,
        mediaType: 10,
      };

      const unknownSectionFields = Object.keys(section).filter(
        (key) => key !== 'items' && !Object.prototype.hasOwnProperty.call(allowed, key)
      );

      if (unknownSectionFields.length) {
        return `${path} contains an unexpected field: ${unknownSectionFields[0]}.`;
      }

      const sectionScalars = Object.fromEntries(
        Object.entries(section).filter(([key]) => key !== 'items')
      );

      const sectionError = validateFields(sectionScalars, allowed, path);
      if (sectionError) return sectionError;

      if (!sectionTypes.has(section.type)) {
        return `${path}.type is not a supported section type.`;
      }

      if (
        section.mediaType !== undefined &&
        !['image', 'video', 'none'].includes(section.mediaType)
      ) {
        return `${path}.mediaType is invalid.`;
      }

      if (section.type === 'media' && section.mediaType === 'video') {
        const mediaUrl = section.mediaUrl || '';

        if (mediaUrl && !/^https:\/\//i.test(mediaUrl)) {
          return `${path}.mediaUrl must be an HTTPS URL for video media.`;
        }
      }

      if (Object.prototype.hasOwnProperty.call(section, 'items')) {
        if (!Array.isArray(section.items)) {
          return `${path}.items must be a list.`;
        }

        if (section.items.length > 30) {
          return `${path}.items cannot contain more than 30 items.`;
        }

        for (let itemIndex = 0; itemIndex < section.items.length; itemIndex += 1) {
          const itemError = validateFields(
            section.items[itemIndex],
            itemFields,
            `${path}.items[${itemIndex}]`
          );

          if (itemError) return itemError;
        }
      }
    }
  }

  return null;
}

function validSlug(slug) {
  return (
    typeof slug === 'string' &&
    slug.length <= 100 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    slug !== 'homepage'
  );
}

// Public: published page content only.
router.get('/pages/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    const page = await CMSPage.findOne({ slug })
      .select('slug publishedContent publishedAt status')
      .lean();

    if (!page || !page.publishedContent) {
      return res.status(404).json({
        success: false,
        message: 'This page has not been published.',
      });
    }

    return res.status(200).json({
      success: true,
      slug: page.slug,
      content: page.publishedContent,
      publishedAt: page.publishedAt,
    });
  } catch (error) {
    console.error('Public CMS page retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve this page.',
    });
  }
});

// Administrator: list CMS pages and their publication status.
router.get('/admin/pages', adminAuth, async (req, res) => {
  try {
    const pages = await CMSPage.find({})
      .select('slug status draftContent.title publishedContent.title updatedBy publishedBy publishedAt updatedAt')
      .sort({ slug: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      pages,
    });
  } catch (error) {
    console.error('CMS page listing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve CMS pages.',
    });
  }
});

// Administrator: permanently delete custom CMS pages only.
const PROTECTED_PAGE_SLUGS = new Set([
  'about-us',
  'careers',
  'clients-partners',
  'contact-us',
  'frequently-asked-questions',
  'our-services',
  'privacy-policy',
  'terms-of-service',
  'testimonials-reviews',
]);

router.delete('/admin/pages/:slug', adminAuth, async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    if (PROTECTED_PAGE_SLUGS.has(slug)) {
      return res.status(403).json({
        success: false,
        message: 'This original GMM website page is protected and cannot be deleted.',
      });
    }

    const page = await CMSPage.findOne({ slug });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: 'CMS page not found. It may already have been deleted.',
      });
    }

    await CMSPage.deleteOne({ _id: page._id });

    return res.status(200).json({
      success: true,
      message: 'Custom website page deleted successfully.',
      slug: page.slug,
    });
  } catch (error) {
    console.error('CMS page deletion failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not delete this website page.',
    });
  }
});

// Administrator: load a page draft, creating an empty draft if necessary.
router.get('/admin/pages/:slug', adminAuth, async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    let page = await CMSPage.findOne({ slug });

    if (!page) {
      page = await CMSPage.create({
        slug,
        updatedBy: req.admin.email || '',
      });
    }

    return res.status(200).json({
      success: true,
      slug: page.slug,
      draftContent: page.draftContent,
      status: page.status,
      publishedAt: page.publishedAt,
      publishedBy: page.publishedBy,
      updatedAt: page.updatedAt,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This CMS page already exists.',
      });
    }

    console.error('CMS page draft retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve this page draft.',
    });
  }
});

// Administrator: create a new page draft.
router.post('/admin/pages', adminAuth, async (req, res) => {
  try {
    const { slug, content } = req.body || {};

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid page slug.',
      });
    }

    const validationError = validatePageContent(content);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const page = await CMSPage.create({
      slug,
      draftContent: content,
      updatedBy: req.admin.email || '',
    });

    return res.status(201).json({
      success: true,
      message: 'Page draft created.',
      slug: page.slug,
      draftContent: page.draftContent,
      status: page.status,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A page with this slug already exists.',
      });
    }

    console.error('CMS page creation failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not create this page draft.',
    });
  }
});

// Administrator: save changes to a draft only.
router.put('/admin/pages/:slug/draft', adminAuth, async (req, res) => {
  try {
    const { slug } = req.params;
    const { content } = req.body || {};

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    const validationError = validatePageContent(content);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const page = await CMSPage.findOneAndUpdate(
      { slug },
      {
        $set: {
          draftContent: content,
          updatedBy: req.admin.email || '',
          status: 'Draft',
        },
      },
      { new: true, runValidators: true }
    );

    if (!page) {
      return res.status(404).json({
        success: false,
        message: 'CMS page not found. Create the page first.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Draft saved. The published page has not changed.',
      slug: page.slug,
      draftContent: page.draftContent,
      status: page.status,
      updatedAt: page.updatedAt,
    });
  } catch (error) {
    console.error('CMS page draft save failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not save this page draft.',
    });
  }
});

// Administrator: publish the saved draft.
router.post('/admin/pages/:slug/publish', adminAuth, async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    const page = await CMSPage.findOne({ slug });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: 'CMS page not found.',
      });
    }

    const validationError = validatePageContent(
      page.draftContent?.toObject
        ? page.draftContent.toObject()
        : page.draftContent
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    page.publishedContent = page.draftContent;
    page.status = 'Published';
    page.publishedBy = req.admin.email || '';
    page.publishedAt = new Date();

    await page.save();

    return res.status(200).json({
      success: true,
      message: 'Page published successfully.',
      slug: page.slug,
      status: page.status,
      publishedAt: page.publishedAt,
      publishedBy: page.publishedBy,
    });
  } catch (error) {
    console.error('CMS page publishing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not publish this page.',
    });
  }
});


// Administrator: unpublish a page while retaining its saved draft.
router.post('/admin/pages/:slug/unpublish', adminAuth, async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page slug.',
      });
    }

    const page = await CMSPage.findOne({ slug });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: 'CMS page not found.',
      });
    }

    page.publishedContent = null;
    page.status = 'Draft';
    page.publishedBy = '';
    page.publishedAt = null;

    await page.save();

    return res.status(200).json({
      success: true,
      message: 'Page unpublished. Its saved draft has been retained.',
      slug: page.slug,
      status: page.status,
    });
  } catch (error) {
    console.error('CMS page unpublishing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not unpublish this page.',
    });
  }
});

module.exports = router;
