import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';

const POSITIONS = [
  'Point Guard (PG)',
  'Shooting Guard (SG)',
  'Small Forward (SF)',
  'Power Forward (PF)',
  'Center (C)',
];

export default function ProfileModal({ onClose }) {
  const { currentUser, updateProfile } = useHoops();

  const [displayName, setDisplayName] = useState(currentUser?.name || '');
  const [position, setPosition] = useState(currentUser?.position || '');
  const [avatar, setAvatar] = useState(currentUser?.avatar || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Please choose an image smaller than 3 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(reader.result);
      setError('');
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!displayName.trim() || !position.trim() || !avatar.trim()) {
      setError('Please fill out all the criteria.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        position: position.trim(),
        avatar,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Please fill out all the criteria.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">Athlete Card</span>
            <h2 className="modal-title">Edit Athlete Profile</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="form-label">Display Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter your display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Primary Position</label>
              <select
                className="form-input"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="">Select your position...</option>
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Profile Photo</label>
              <input
                type="file"
                accept="image/*"
                className="form-input"
                onChange={handleImageUpload}
              />
              {avatar && (
                <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img
                    src={avatar}
                    alt="Profile preview"
                    style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Photo ready</span>
                </div>
              )}
            </div>

            {error && (
              <p role="alert" style={{ color: '#dc2626', fontWeight: 600, margin: 0 }}>
                {error}
              </p>
            )}
          </div>

          <div className="modal-actions-bar">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
