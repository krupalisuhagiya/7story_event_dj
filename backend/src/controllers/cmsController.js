import * as cmsService from '../services/cmsService.js';

// Gallery Controllers
export const getGallery = async (req, res, next) => {
  try {
    const { category, all } = req.query;
    const onlyActive = all !== 'true';
    const items = await cmsService.getGalleryItems({ category, onlyActive });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    next(error);
  }
};

export const createGallery = async (req, res, next) => {
  try {
    const { title, category, image_url, caption, display_order } = req.body;
    if (!image_url) {
      return res.status(400).json({ success: false, message: 'Image URL is required' });
    }
    const item = await cmsService.createGalleryItem({ title, category, image_url, caption, display_order });
    res.status(201).json({ success: true, message: 'Gallery photo added', data: item });
  } catch (error) {
    next(error);
  }
};

export const updateGallery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await cmsService.updateGalleryItem(id, req.body);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Gallery item not found' });
    }
    res.status(200).json({ success: true, message: 'Gallery item updated', data: item });
  } catch (error) {
    next(error);
  }
};

export const deleteGallery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await cmsService.deleteGalleryItem(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Gallery item not found' });
    }
    res.status(200).json({ success: true, message: 'Gallery item deleted' });
  } catch (error) {
    next(error);
  }
};

// Video Controllers
export const getVideos = async (req, res, next) => {
  try {
    const { category, all } = req.query;
    const onlyActive = all !== 'true';
    const items = await cmsService.getVideoItems({ category, onlyActive });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    next(error);
  }
};

export const createVideo = async (req, res, next) => {
  try {
    const { title, category, video_url, thumbnail_url, duration, display_order } = req.body;
    if (!title || !video_url) {
      return res.status(400).json({ success: false, message: 'Title and Video URL are required' });
    }
    const item = await cmsService.createVideoItem({ title, category, video_url, thumbnail_url, duration, display_order });
    res.status(201).json({ success: true, message: 'Video added', data: item });
  } catch (error) {
    next(error);
  }
};

export const updateVideo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await cmsService.updateVideoItem(id, req.body);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Video item not found' });
    }
    res.status(200).json({ success: true, message: 'Video updated', data: item });
  } catch (error) {
    next(error);
  }
};

export const deleteVideo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await cmsService.deleteVideoItem(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Video item not found' });
    }
    res.status(200).json({ success: true, message: 'Video deleted' });
  } catch (error) {
    next(error);
  }
};
