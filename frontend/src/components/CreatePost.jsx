import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Send, X } from 'lucide-react';
import { getAvatarMeta, useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const CreatePost = ({ onPostCreated }) => {
  const { user, showToast } = useAuth();
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const avatar = getAvatarMeta(user?.username);

  const clearImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      const msg = 'Only JPG, JPEG, PNG, and WEBP images are supported.';
      setErrorMsg(msg);
      showToast(msg, 'error');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      const msg = 'Image size must be 5 MB or less.';
      setErrorMsg(msg);
      showToast(msg, 'error');
      e.target.value = '';
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedContent = content.trim();
    if (!trimmedContent && !imageFile) {
      const msg = 'Please write something or select an image before publishing.';
      setErrorMsg(msg);
      return;
    }

    const formData = new FormData();
    if (trimmedContent) {
      formData.append('content', trimmedContent);
    }
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSubmitting(true);
      const data = await postsAPI.createPost(formData);
      setContent('');
      clearImage();
      showToast('Post published successfully!', 'success');
      onPostCreated?.(data.post);
    } catch (err) {
      setErrorMsg(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="create-post-card" aria-label="Create a post">
      <div className="create-post-header">
        <span
          className="avatar avatar-md"
          style={{ backgroundColor: avatar.color }}
        >
          {avatar.initials}
        </span>
        <div>
          <div className="create-post-author">{user?.username}</div>
          <div className="create-post-subtitle">Share with the community</div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="create-post-textarea" className="sr-only">
          What&apos;s on your mind?
        </label>
        <textarea
          id="create-post-textarea"
          className="create-post-textarea"
          placeholder="What's on your mind?"
          maxLength={2000}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (errorMsg) setErrorMsg('');
          }}
          disabled={submitting}
        />

        {imagePreview && (
          <div className="image-preview-box">
            <img
              src={imagePreview}
              alt="Selected upload preview"
              className="image-preview-img"
            />
            <button
              type="button"
              className="remove-image-btn"
              onClick={clearImage}
              aria-label="Remove selected image"
              disabled={submitting}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {errorMsg && (
          <p className="field-error" style={{ marginTop: 8 }} role="alert">
            {errorMsg}
          </p>
        )}

        <div className="create-post-footer">
          <div className="create-post-tools">
            <input
              ref={fileInputRef}
              id="post-image-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleFileChange}
              disabled={submitting}
            />
            <button
              type="button"
              className="upload-trigger-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={submitting}
            >
              <ImagePlus size={18} color="var(--primary)" />
              <span>{imageFile ? 'Change Image' : 'Add Photo'}</span>
            </button>

            <span
              className={`char-counter ${content.length > 1800 ? 'near-limit' : ''}`}
            >
              {content.length}/2000
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || (!content.trim() && !imageFile)}
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="spinner-icon" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <Send size={16} />
                <span>Publish</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};

export default CreatePost;
