const express = require('express');
const mongoose = require('mongoose');
const BlogPost = require('../models/BlogPost');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();

const contentFields = [
  'title',
  'category',
  'tags',
  'summary',
  'body',
  'featuredImageUrl',
  'featuredImageAlt',
  'seoTitle',
  'seoDescription',
];

function validSlug(slug) {
  return (
    typeof slug === 'string' &&
    slug.length <= 120 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    !['admin', 'api', 'blog'].includes(slug)
  );
}

function validateContent(content) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return 'Article content must be an object.';
  }

  for (const key of Object.keys(content)) {
    if (!contentFields.includes(key)) {
      return `Unsupported article field: ${key}.`;
    }
  }

  if (typeof content.title !== 'string' || !content.title.trim()) {
    return 'Article title is required.';
  }

  const limits = {
    title: 200,
    category: 100,
    summary: 3000,
    body: 50000,
    featuredImageUrl: 1000,
    featuredImageAlt: 300,
    seoTitle: 200,
    seoDescription: 500,
  };

  for (const [field, limit] of Object.entries(limits)) {
    if (
      content[field] !== undefined &&
      (typeof content[field] !== 'string' || content[field].length > limit)
    ) {
      return `${field} must be text no longer than ${limit} characters.`;
    }
  }

  if (content.tags !== undefined) {
    if (
      !Array.isArray(content.tags) ||
      content.tags.length > 20 ||
      content.tags.some(
        (tag) => typeof tag !== 'string' || tag.length > 50
      )
    ) {
      return 'Tags must be a list of up to 20 text values, each no longer than 50 characters.';
    }
  }

  if (content.featuredImageUrl) {
    try {
      const imageUrl = new URL(content.featuredImageUrl);
      if (
        imageUrl.protocol !== 'https:' ||
        !imageUrl.hostname ||
        imageUrl.username ||
        imageUrl.password
      ) {
        return 'Featured image URL must be a valid HTTPS URL.';
      }
    } catch {
      return 'Featured image URL must be a valid HTTPS URL.';
    }
  }

  return null;
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// PUBLIC: Return published articles only.
router.get('/posts', async (req, res) => {
  try {
    const posts = await BlogPost.find({
      status: 'Published',
      publishedContent: { $ne: null },
    })
      .select('slug publishedContent publishedAt createdAt updatedAt')
      .sort({ publishedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts: posts.map((post) => ({
        slug: post.slug,
        ...post.publishedContent,
        publishedAt: post.publishedAt,
      })),
    });
  } catch (error) {
    console.error('Public blog listing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve blog articles.',
    });
  }
});

// PUBLIC: Return one published article only.
router.get('/posts/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article slug.',
      });
    }

    const post = await BlogPost.findOne({
      slug,
      status: 'Published',
      publishedContent: { $ne: null },
    })
      .select('slug publishedContent publishedAt')
      .lean();

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    return res.status(200).json({
      success: true,
      slug: post.slug,
      content: post.publishedContent,
      publishedAt: post.publishedAt,
    });
  } catch (error) {
    console.error('Public blog article retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve this article.',
    });
  }
});

// ADMIN: List all articles, including drafts.
router.get('/admin/posts', adminAuth, async (req, res) => {
  try {
    const posts = await BlogPost.find({})
      .select('slug draftContent.title status updatedBy publishedBy publishedAt createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      posts,
    });
  } catch (error) {
    console.error('Admin blog listing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve blog articles.',
    });
  }
});

// ADMIN: Create a new article draft.
router.post('/admin/posts', adminAuth, async (req, res) => {
  try {
    const { slug, content } = req.body || {};

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid article slug.',
      });
    }

    const validationError = validateContent(content);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const post = await BlogPost.create({
      slug,
      draftContent: content,
      createdBy: req.admin.email || '',
      updatedBy: req.admin.email || '',
    });

    return res.status(201).json({
      success: true,
      message: 'Article draft created.',
      post,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An article with this slug already exists.',
      });
    }

    console.error('Blog article creation failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not create article draft.',
    });
  }
});

// ADMIN: Retrieve an article draft.
router.get('/admin/posts/:id', adminAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article ID.',
      });
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    return res.status(200).json({
      success: true,
      post,
    });
  } catch (error) {
    console.error('Blog draft retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not retrieve article draft.',
    });
  }
});

// ADMIN: Save draft changes without changing the public article.
router.put('/admin/posts/:id/draft', adminAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article ID.',
      });
    }

    const { slug, content } = req.body || {};

    if (!validSlug(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid article slug.',
      });
    }

    const validationError = validateContent(content);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    if (post.publishedContent && slug !== post.slug) {
      return res.status(409).json({
        success: false,
        message: 'Unpublish the article before changing its URL slug.',
      });
    }

    post.slug = slug;
    post.draftContent = content;
    post.updatedBy = req.admin.email || '';

    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Article draft saved. Published content is unchanged.',
      post,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An article with this slug already exists.',
      });
    }

    console.error('Blog draft save failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not save article draft.',
    });
  }
});

// ADMIN: Publish the saved draft.
router.post('/admin/posts/:id/publish', adminAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article ID.',
      });
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    const validationError = validateContent(post.draftContent.toObject());
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    post.publishedContent = post.draftContent.toObject();
    post.status = 'Published';
    post.publishedBy = req.admin.email || '';
    post.publishedAt = new Date();

    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Article published successfully.',
      slug: post.slug,
      publishedAt: post.publishedAt,
    });
  } catch (error) {
    console.error('Blog article publishing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not publish article.',
    });
  }
});

// ADMIN: Unpublish an article without deleting its draft.
router.post('/admin/posts/:id/unpublish', adminAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article ID.',
      });
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    post.publishedContent = null;
    post.status = 'Draft';
    post.publishedAt = null;
    post.publishedBy = '';

    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Article unpublished. Its draft has been retained.',
    });
  } catch (error) {
    console.error('Blog article unpublishing failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not unpublish article.',
    });
  }
});

// ADMIN: Delete an article permanently.
router.delete('/admin/posts/:id', adminAuth, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid article ID.',
      });
    }

    const post = await BlogPost.findByIdAndDelete(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Article not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Article deleted.',
    });
  } catch (error) {
    console.error('Blog article deletion failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not delete article.',
    });
  }
});

module.exports = router;
