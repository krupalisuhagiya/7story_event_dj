import React, { useState, useEffect, useCallback } from 'react';

function CmsTab({ apiBase, token }) {
  const [subTab, setSubTab] = useState('gallery'); // 'gallery' or 'videos'
  const [gallery, setGallery] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

  const [galleryForm, setGalleryForm] = useState({
    title: '',
    category: 'Wedding',
    image_url: '',
    caption: '',
    display_order: 1,
  });

  const [videoForm, setVideoForm] = useState({
    title: '',
    category: 'Wedding',
    video_url: '',
    duration: '2:30',
    display_order: 1,
  });

  const fetchCmsData = useCallback(async () => {
    setLoading(true);
    try {
      const [galRes, vidRes] = await Promise.all([
        fetch(`${apiBase}/cms/gallery?all=true`),
        fetch(`${apiBase}/cms/videos?all=true`),
      ]);
      const galData = await galRes.json();
      const vidData = await vidRes.json();

      if (galData.success) setGallery(galData.data || []);
      if (vidData.success) setVideos(vidData.data || []);
    } catch (err) {
      console.error('Error fetching CMS data:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    fetchCmsData();
  }, [fetchCmsData]);

  // Gallery Handlers
  const handleAddGallery = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/cms/gallery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(galleryForm),
      });
      const data = await res.json();
      if (data.success) {
        setShowGalleryModal(false);
        setGalleryForm({ title: '', category: 'Wedding', image_url: '', caption: '', display_order: 1 });
        fetchCmsData();
      } else {
        alert(data.message || 'Failed to add gallery item');
      }
    } catch (err) {
      alert('Error adding photo: ' + err.message);
    }
  };

  const handleToggleGalleryActive = async (item) => {
    try {
      const res = await fetch(`${apiBase}/cms/gallery/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !item.is_active }),
      });
      const data = await res.json();
      if (data.success) {
        setGallery(prev => prev.map(g => g.id === item.id ? { ...g, is_active: !g.is_active } : g));
      }
    } catch (err) {
      console.error('Toggle active error:', err);
    }
  };

  const handleDeleteGallery = async (id) => {
    if (!window.confirm('Delete this photo from the website gallery?')) return;
    try {
      const res = await fetch(`${apiBase}/cms/gallery/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setGallery(prev => prev.filter(g => g.id !== id));
      }
    } catch (err) {
      alert('Error deleting photo: ' + err.message);
    }
  };

  // Video Handlers
  const handleAddVideo = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/cms/videos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(videoForm),
      });
      const data = await res.json();
      if (data.success) {
        setShowVideoModal(false);
        setVideoForm({ title: '', category: 'Wedding', video_url: '', duration: '2:30', display_order: 1 });
        fetchCmsData();
      } else {
        alert(data.message || 'Failed to add video');
      }
    } catch (err) {
      alert('Error adding video: ' + err.message);
    }
  };

  const handleDeleteVideo = async (id) => {
    if (!window.confirm('Delete this video from the website?')) return;
    try {
      const res = await fetch(`${apiBase}/cms/videos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setVideos(prev => prev.filter(v => v.id !== id));
      }
    } catch (err) {
      alert('Error deleting video: ' + err.message);
    }
  };

  const filteredGallery = gallery.filter(g => categoryFilter === 'ALL' || g.category === categoryFilter);

  return (
    <div className="tab-pane-content">
      {/* Header */}
      <div className="tab-header-row">
        <div>
          <h3>Dynamic Website Content (CMS)</h3>
          <p className="tab-subtitle">Add and manage photos and videos displayed on the public website showcase.</p>
        </div>
        <div className="tab-header-actions">
          <div className="view-mode-toggle">
            <button
              className={`toggle-btn ${subTab === 'gallery' ? 'active' : ''}`}
              onClick={() => setSubTab('gallery')}
            >
              <i className="fas fa-images"></i> Photos Gallery ({gallery.length})
            </button>
            <button
              className={`toggle-btn ${subTab === 'videos' ? 'active' : ''}`}
              onClick={() => setSubTab('videos')}
            >
              <i className="fas fa-video"></i> Video Showcase ({videos.length})
            </button>
          </div>

          {subTab === 'gallery' ? (
            <button className="primary-add-btn" onClick={() => setShowGalleryModal(true)}>
              <i className="fas fa-plus"></i> Add Photo
            </button>
          ) : (
            <button className="primary-add-btn" onClick={() => setShowVideoModal(true)}>
              <i className="fas fa-plus"></i> Add Video
            </button>
          )}
        </div>
      </div>

      {/* Gallery Subtab */}
      {subTab === 'gallery' ? (
        <div>
          {/* Category Filter */}
          <div className="table-filter-bar" style={{ marginBottom: '20px' }}>
            <div className="status-tabs">
              {['ALL', 'Wedding', 'Haldi', 'Corporate', 'DJ Night', 'Dayro'].map(cat => (
                <button
                  key={cat}
                  className={`tab-btn ${categoryFilter === cat ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="table-loading"><i className="fas fa-spinner fa-spin"></i> Loading media...</div>
          ) : filteredGallery.length === 0 ? (
            <div className="table-empty">
              <i className="fas fa-image"></i>
              <h4>No photos in this category</h4>
              <p>Click "Add Photo" above to upload or link a new photo.</p>
            </div>
          ) : (
            <div className="cms-grid">
              {filteredGallery.map(item => (
                <div key={item.id} className={`cms-card ${!item.is_active ? 'inactive' : ''}`}>
                  <div className="cms-image-wrap">
                    <img src={item.image_url} alt={item.title || 'Gallery'} />
                    <span className="cms-category-pill">{item.category}</span>
                    <span className="cms-order-badge">#{item.display_order}</span>
                  </div>
                  <div className="cms-card-body">
                    <h4>{item.title || 'Untitled Photo'}</h4>
                    <p className="cms-caption">{item.caption || 'No caption provided'}</p>
                    <div className="cms-card-footer">
                      <button
                        className={`status-chip ${item.is_active ? 'active-chip' : 'inactive-chip'}`}
                        onClick={() => handleToggleGalleryActive(item)}
                        title="Click to toggle visibility on website"
                      >
                        {item.is_active ? 'Visible on Website' : 'Hidden'}
                      </button>
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDeleteGallery(item.id)}
                        title="Delete photo"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Videos Subtab */
        <div>
          {loading ? (
            <div className="table-loading"><i className="fas fa-spinner fa-spin"></i> Loading videos...</div>
          ) : videos.length === 0 ? (
            <div className="table-empty">
              <i className="fas fa-video"></i>
              <h4>No videos added yet</h4>
              <p>Click "Add Video" above to feature an event highlight reel.</p>
            </div>
          ) : (
            <div className="cms-grid">
              {videos.map(item => (
                <div key={item.id} className="cms-card">
                  <div className="cms-video-wrap">
                    <video src={item.video_url} controls preload="metadata" />
                    <span className="cms-category-pill">{item.category || 'General'}</span>
                    {item.duration && <span className="cms-duration-pill">{item.duration}</span>}
                  </div>
                  <div className="cms-card-body">
                    <h4>{item.title}</h4>
                    <p className="cms-caption" style={{ wordBreak: 'break-all' }}>{item.video_url}</p>
                    <div className="cms-card-footer">
                      <span className="event-badge">Order: #{item.display_order}</span>
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDeleteVideo(item.id)}
                        title="Delete video"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Photo Modal */}
      {showGalleryModal && (
        <div className="modal-backdrop" onClick={() => setShowGalleryModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add New Photo to Gallery</h3>
              <button className="modal-close" onClick={() => setShowGalleryModal(false)}><i className="fas fa-times"></i></button>
            </div>
            <form onSubmit={handleAddGallery}>
              <div className="modal-body">
                <div className="admin-form-group">
                  <label>Photo Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Stage & Sound Setup"
                    value={galleryForm.title}
                    onChange={e => setGalleryForm({ ...galleryForm, title: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Category</label>
                  <select
                    value={galleryForm.category}
                    onChange={e => setGalleryForm({ ...galleryForm, category: e.target.value })}
                  >
                    <option>Wedding</option>
                    <option>Haldi</option>
                    <option>Corporate</option>
                    <option>DJ Night</option>
                    <option>Dayro</option>
                    <option>Engagement</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label>Image URL or Public Path *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. /images/wedding.jpg or https://..."
                    value={galleryForm.image_url}
                    onChange={e => setGalleryForm({ ...galleryForm, image_url: e.target.value })}
                  />
                  <small style={{ color: '#64748b', fontSize: '11px' }}>
                    Tip: Use an existing public asset like <code>/images/wedding.jpg</code> or an external image link.
                  </small>
                </div>
                <div className="admin-form-group">
                  <label>Caption / Description</label>
                  <textarea
                    rows={2}
                    placeholder="Brief description for website visitors"
                    value={galleryForm.caption}
                    onChange={e => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Display Order (Priority)</label>
                  <input
                    type="number"
                    value={galleryForm.display_order}
                    onChange={e => setGalleryForm({ ...galleryForm, display_order: parseInt(e.target.value, 10) || 1 })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowGalleryModal(false)}>Cancel</button>
                <button type="submit" className="primary-add-btn">Add Photo</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Video Modal */}
      {showVideoModal && (
        <div className="modal-backdrop" onClick={() => setShowVideoModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Video Showcase</h3>
              <button className="modal-close" onClick={() => setShowVideoModal(false)}><i className="fas fa-times"></i></button>
            </div>
            <form onSubmit={handleAddVideo}>
              <div className="modal-body">
                <div className="admin-form-group">
                  <label>Video Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DJ Night Live Performance"
                    value={videoForm.title}
                    onChange={e => setVideoForm({ ...videoForm, title: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Category</label>
                  <select
                    value={videoForm.category}
                    onChange={e => setVideoForm({ ...videoForm, category: e.target.value })}
                  >
                    <option>Wedding</option>
                    <option>DJ Night</option>
                    <option>Dayro</option>
                    <option>Corporate</option>
                    <option>Highlights</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label>Video URL / Path *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. /images/video/dj.mp4 or YouTube / Reel URL"
                    value={videoForm.video_url}
                    onChange={e => setVideoForm({ ...videoForm, video_url: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 3:15"
                    value={videoForm.duration}
                    onChange={e => setVideoForm({ ...videoForm, duration: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Display Order</label>
                  <input
                    type="number"
                    value={videoForm.display_order}
                    onChange={e => setVideoForm({ ...videoForm, display_order: parseInt(e.target.value, 10) || 1 })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowVideoModal(false)}>Cancel</button>
                <button type="submit" className="primary-add-btn">Add Video</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CmsTab;
