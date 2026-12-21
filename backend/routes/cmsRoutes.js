const express = require('express');
const HomePageContent = require('../models/HomePageContent');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();

const MAX_CONTENT_BYTES = 80000;

function validateContent(content) {
  const MAX_CONTENT_BYTES = 80000;

  const item = (fields, maxItems) => ({
    array: true,
    maxItems,
    fields,
  });

  const schema = {
    navigation: {
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 12),
    },
    hero: {
      eyebrow: 150,
      titleLine1: 150,
      titleLine2: 150,
      description: 3000,
      primaryCtaLabel: 100,
      primaryCtaHref: 300,
      secondaryCtaLabel: 100,
      secondaryCtaHref: 300,
      trustIndicators: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 6),
    },
    accountTypes: {
      heading: 200,
      subtitle: 3000,
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 4),
    },
    howItWorks: {
      heading: 200,
      subtitle: 3000,
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 8),
    },
    benefits: {
      heading: 200,
      subtitle: 3000,
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 8),
    },
    capabilities: {
      heading: 200,
      subtitle: 3000,
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 8),
    },
    sourcing: {
      eyebrow: 150,
      heading: 250,
      description: 3000,
      buttonLabel: 100,
      buttonHref: 300,
      facts: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 8),
    },
    businessModel: {
      label: 150,
      heading: 250,
      description: 3000,
    },
    faqs: {
      heading: 200,
      subtitle: 3000,
      items: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 20),
    },
    cta: {
      heading: 250,
      description: 3000,
      buttonLabel: 100,
      buttonHref: 300,
    },
    footer: {
      copyrightText: 250,
      links: item({
        number: 10, title: 200, description: 3000,
        note: 500, label: 150, href: 300,
        question: 300, answer: 3000,
      }, 12),
    },
  };

  function isPlainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function validateObject(value, allowed, path) {
    if (!isPlainObject(value)) {
      return `${path} must be an object.`;
    }

    for (const key of Object.keys(value)) {
      if (!Object.prototype.hasOwnProperty.call(allowed, key)) {
        return `Unexpected field: ${path}.${key}.`;
      }
    }

    for (const [key, rule] of Object.entries(allowed)) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) continue;

      const child = value[key];
      const fieldPath = `${path}.${key}`;

      if (rule && typeof rule === 'object' && rule.array) {
        if (!Array.isArray(child)) {
          return `${fieldPath} must be a list.`;
        }

        if (child.length > rule.maxItems) {
          return `${fieldPath} exceeds the maximum of ${rule.maxItems} items.`;
        }

        for (let index = 0; index < child.length; index += 1) {
          const error = validateObject(
            child[index],
            rule.fields,
            `${fieldPath}[${index}]`
          );

          if (error) return error;
        }

        continue;
      }

      if (rule && typeof rule === 'object') {
        const error = validateObject(child, rule, fieldPath);
        if (error) return error;
        continue;
      }

      if (typeof child !== 'string') {
        return `${fieldPath} must be text.`;
      }

      if (child.length > rule) {
        return `${fieldPath} exceeds the ${rule}-character limit.`;
      }

      if (
        (key === 'href' || key.endsWith('Href')) &&
        child.trim()
      ) {
        const href = child.trim();
        let safe = false;

        if (/^#[A-Za-z][A-Za-z0-9_-]*$/.test(href)) {
          safe = true;
        } else if (
          href.startsWith('/') &&
          !href.startsWith('//') &&
          !/[\\\s\u0000-\u001f]/.test(href)
        ) {
          safe = true;
        } else if (/^https:\/\//i.test(href)) {
          try {
            const parsed = new URL(href);
            safe =
              parsed.protocol === 'https:' &&
              Boolean(parsed.hostname) &&
              !parsed.username &&
              !parsed.password;
          } catch {
            safe = false;
          }
        }

        if (!safe) {
          return `Invalid link destination in ${fieldPath}. Use a site path, valid fragment or HTTPS URL.`;
        }
      }
    }

    return null;
  }

  if (!isPlainObject(content)) {
    return 'Homepage content must be a valid object.';
  }

  let serialized;

  try {
    serialized = JSON.stringify(content);
  } catch {
    return 'Homepage content could not be processed.';
  }

  if (Buffer.byteLength(serialized, 'utf8') > MAX_CONTENT_BYTES) {
    return 'Homepage content is too large.';
  }

  const validationError = validateObject(content, schema, 'homepage');

  if (validationError) return validationError;

  const hasHero =
    content.hero &&
    typeof content.hero.titleLine1 === 'string' &&
    content.hero.titleLine1.trim() &&
    typeof content.hero.description === 'string' &&
    content.hero.description.trim();

  if (!hasHero) {
    return 'Homepage content must include a hero title and description.';
  }

  return null;
}

// Public: return published homepage content only.
router.get('/homepage', async (req, res) => {
  try {
    const page = await HomePageContent.findOne({ key: 'homepage' })
      .select('publishedContent publishedAt status')
      .lean();

    if (!page || !page.publishedContent) {
      return res.status(404).json({
        success: false,
        message: 'Homepage content has not been published yet.',
      });
    }

    return res.status(200).json({
      success: true,
      content: page.publishedContent,
      publishedAt: page.publishedAt,
    });
  } catch (error) {
    console.error('Public homepage retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve homepage content.',
    });
  }
});

// Administrator: retrieve current draft and publishing information.
router.get('/admin/homepage', adminAuth, async (req, res) => {
  try {
    let page = await HomePageContent.findOne({ key: 'homepage' });

    if (!page) {
      page = await HomePageContent.create({
        key: 'homepage',
        updatedBy: req.admin.email,
      });
    }

    return res.status(200).json({
      success: true,
      draftContent: page.draftContent,
      status: page.status,
      publishedAt: page.publishedAt,
      publishedBy: page.publishedBy,
      updatedAt: page.updatedAt,
    });
  } catch (error) {
    console.error('Admin homepage retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve homepage draft.',
    });
  }
});

// Administrator: save draft without changing published content.
router.put('/admin/homepage/draft', adminAuth, async (req, res) => {
  try {
    const content = req.body?.content;
    const validationError = validateContent(content);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const page = await HomePageContent.findOneAndUpdate(
      { key: 'homepage' },
      {
        $set: {
          draftContent: content,
          updatedBy: req.admin.email,
        },
        $setOnInsert: {
          key: 'homepage',
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Homepage draft saved. The live website has not been changed.',
      draftContent: page.draftContent,
      status: page.status,
      updatedAt: page.updatedAt,
    });
  } catch (error) {
    console.error('Homepage draft save failed:', error);
    return res.status(400).json({
      success: false,
      message: 'Could not save homepage draft. Check the supplied content.',
    });
  }
});

// Administrator: publish the saved draft.
router.post('/admin/homepage/publish', adminAuth, async (req, res) => {
  try {
    const page = await HomePageContent.findOne({ key: 'homepage' });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: 'Save a homepage draft before publishing.',
      });
    }

    const validationError = validateContent(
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
    page.publishedBy = req.admin.email;
    page.publishedAt = new Date();

    await page.save();

    return res.status(200).json({
      success: true,
      message: 'Homepage draft published successfully.',
      status: page.status,
      publishedAt: page.publishedAt,
    });
  } catch (error) {
    console.error('Homepage publishing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not publish homepage content.',
    });
  }
});

module.exports = router;
