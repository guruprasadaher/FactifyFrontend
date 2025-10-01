import { RequestHandler } from "express";
import { BlogPost, IBlogPost, IComment } from "../models/blog";
import { UserModel } from "../models/user";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

// Configure multer for blog media uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'server/uploads/blog');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/webm', 'video/quicktime',
      'application/pdf', 'text/plain'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Get all blog posts with pagination and filtering
export const getBlogPosts: RequestHandler = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      tags,
      author,
      featured,
      search,
      sortBy = 'publishedAt',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build filter query
    const filter: any = { published: true };

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (tags) {
      const tagArray = (tags as string).split(',');
      filter.tags = { $in: tagArray };
    }

    if (author) {
      filter['author.userId'] = author;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { excerpt: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort query
    const sort: any = {};
    sort[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

    const posts = await BlogPost.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .select('-content'); // Exclude full content for list view

    const total = await BlogPost.countDocuments(filter);

    res.json({
      posts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    res.status(500).json({ error: 'Failed to fetch blog posts' });
  }
};

// Get a single blog post by slug
export const getBlogPost: RequestHandler = async (req, res) => {
  try {
    const { slug } = req.params;
    
    const post = await BlogPost.findOneAndUpdate(
      { slug, published: true },
      { $inc: { views: 1 } }, // Increment view count
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    res.json(post);
  } catch (error) {
    console.error('Error fetching blog post:', error);
    res.status(500).json({ error: 'Failed to fetch blog post' });
  }
};

// Create a new blog post
export const createBlogPost: RequestHandler = async (req, res) => {
  try {
    const {
      title,
      excerpt,
      content,
      category,
      tags,
      featured = false,
      coverImage,
      seoTitle,
      seoDescription
    } = req.body;

    const { userId } = req.body; // Should come from auth middleware

    // Get user details
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create blog post
    const blogPost = new BlogPost({
      title,
      excerpt,
      content,
      author: {
        userId: user._id.toString(),
        name: user.name,
        avatar: user.avatar || user.name.charAt(0).toUpperCase(),
        role: user.role
      },
      category,
      tags: Array.isArray(tags) ? tags : tags.split(',').map((tag: string) => tag.trim()),
      featured,
      coverImage,
      seoTitle: seoTitle || title,
      seoDescription: seoDescription || excerpt,
      mediaFiles: []
    });

    await blogPost.save();

    res.status(201).json({
      message: 'Blog post created successfully',
      post: blogPost
    });
  } catch (error) {
    console.error('Error creating blog post:', error);
    res.status(500).json({ error: 'Failed to create blog post' });
  }
};

// Update a blog post
export const updateBlogPost: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // Should come from auth middleware
    
    const post = await BlogPost.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    // Check if user owns the post or is admin
    const user = await UserModel.findById(userId);
    if (post.author.userId !== userId && user?.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to update this post' });
    }

    const {
      title,
      excerpt,
      content,
      category,
      tags,
      featured,
      coverImage,
      published,
      seoTitle,
      seoDescription
    } = req.body;

    // Update fields
    if (title) post.title = title;
    if (excerpt) post.excerpt = excerpt;
    if (content) post.content = content;
    if (category) post.category = category;
    if (tags) post.tags = Array.isArray(tags) ? tags : tags.split(',').map((tag: string) => tag.trim());
    if (featured !== undefined) post.featured = featured;
    if (coverImage) post.coverImage = coverImage;
    if (published !== undefined) post.published = published;
    if (seoTitle) post.seoTitle = seoTitle;
    if (seoDescription) post.seoDescription = seoDescription;

    await post.save();

    res.json({
      message: 'Blog post updated successfully',
      post
    });
  } catch (error) {
    console.error('Error updating blog post:', error);
    res.status(500).json({ error: 'Failed to update blog post' });
  }
};

// Delete a blog post
export const deleteBlogPost: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // Should come from auth middleware
    
    const post = await BlogPost.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    // Check if user owns the post or is admin
    const user = await UserModel.findById(userId);
    if (post.author.userId !== userId && user?.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    await BlogPost.findByIdAndDelete(id);

    res.json({ message: 'Blog post deleted successfully' });
  } catch (error) {
    console.error('Error deleting blog post:', error);
    res.status(500).json({ error: 'Failed to delete blog post' });
  }
};

// Like/unlike a blog post
export const toggleLikeBlogPost: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // Should come from auth middleware

    const post = await BlogPost.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    const hasLiked = post.likedBy.includes(userId);

    if (hasLiked) {
      // Unlike
      post.likedBy = post.likedBy.filter(id => id !== userId);
      post.likes = Math.max(0, post.likes - 1);
    } else {
      // Like
      post.likedBy.push(userId);
      post.likes += 1;
    }

    await post.save();

    res.json({
      message: hasLiked ? 'Post unliked' : 'Post liked',
      likes: post.likes,
      hasLiked: !hasLiked
    });
  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
};

// Add a comment to a blog post
export const addComment: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, parentId, userId } = req.body; // Should come from auth middleware

    const post = await BlogPost.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const comment: IComment = {
      id: uuidv4(),
      author: {
        userId: user._id.toString(),
        name: user.name,
        avatar: user.avatar || user.name.charAt(0).toUpperCase()
      },
      content,
      publishedAt: new Date(),
      likes: 0,
      likedBy: [],
      parentId
    } as IComment;

    if (parentId) {
      // This is a reply to another comment
      const parentComment = post.comments.find(c => c.id === parentId);
      if (parentComment) {
        if (!parentComment.replies) {
          parentComment.replies = [];
        }
        parentComment.replies.push(comment);
      }
    } else {
      // This is a top-level comment
      post.comments.push(comment);
    }

    await post.save();

    res.status(201).json({
      message: 'Comment added successfully',
      comment
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

// Upload media for blog post
export const uploadBlogMedia: RequestHandler = async (req, res) => {
  try {
    upload.single('file')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { alt, caption } = req.body;

      const mediaFile = {
        id: uuidv4(),
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/api/files/blog/${req.file.filename}`,
        type: req.file.mimetype.startsWith('image/') ? 'image' : 
              req.file.mimetype.startsWith('video/') ? 'video' : 'document',
        uploadedAt: new Date(),
        alt,
        caption
      };

      res.json({
        message: 'File uploaded successfully',
        file: mediaFile
      });
    });
  } catch (error) {
    console.error('Error uploading media:', error);
    res.status(500).json({ error: 'Failed to upload media' });
  }
};

// Serve blog media files
export const serveBlogMedia: RequestHandler = (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.cwd(), 'server/uploads/blog', filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving media:', error);
    res.status(500).json({ error: 'Failed to serve media' });
  }
};

// Get user's blog posts
export const getUserBlogPosts: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10, published } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = { 'author.userId': userId };
    
    if (published !== undefined) {
      filter.published = published === 'true';
    }

    const posts = await BlogPost.find(filter)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .select('-content');

    const total = await BlogPost.countDocuments(filter);

    res.json({
      posts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching user blog posts:', error);
    res.status(500).json({ error: 'Failed to fetch user blog posts' });
  }
};

// Get blog statistics
export const getBlogStats: RequestHandler = async (req, res) => {
  try {
    const totalPosts = await BlogPost.countDocuments({ published: true });
    const totalViews = await BlogPost.aggregate([
      { $match: { published: true } },
      { $group: { _id: null, totalViews: { $sum: '$views' } } }
    ]);
    const totalLikes = await BlogPost.aggregate([
      { $match: { published: true } },
      { $group: { _id: null, totalLikes: { $sum: '$likes' } } }
    ]);
    const totalComments = await BlogPost.aggregate([
      { $match: { published: true } },
      { $group: { _id: null, totalComments: { $sum: { $size: '$comments' } } } }
    ]);

    const categoryStats = await BlogPost.aggregate([
      { $match: { published: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    res.json({
      totalPosts,
      totalViews: totalViews[0]?.totalViews || 0,
      totalLikes: totalLikes[0]?.totalLikes || 0,
      totalComments: totalComments[0]?.totalComments || 0,
      categoryStats
    });
  } catch (error) {
    console.error('Error fetching blog stats:', error);
    res.status(500).json({ error: 'Failed to fetch blog stats' });
  }
};
