import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';
import { UCLA_COURTS, GAME_FORMATS, SKILL_LEVELS } from '../data/uclaCourts';

export default function CreateMatchModal({ onClose, onCreated }) {
  const { createMatch } = useHoops();

  const [courtId, setCourtId] = useState('');
  const [title, setTitle] = useState('');
  const [formatId, setFormatId] = useState(GAME_FORMATS[0].id);
  const [maxPlayers, setMaxPlayers] = useState(GAME_FORMATS[0].defaultMaxPlayers);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [skillLevel, setSkillLevel] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedCourt = UCLA_COURTS.find(c => c.id === courtId) || null;

  function handleFormatChange(newFormatId) {
    setFormatId(newFormatId);
    const fmt = GAME_FORMATS.find(f => f.id === newFormatId);
    if (fmt) {
      setMaxPlayers(fmt.defaultMaxPlayers);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const missing = [];
    if (!title.trim()) missing.push('a title');
    if (!selectedCourt) missing.push('a court location');
    if (!date.trim() || !time.trim()) missing.push('a date and time');
    if (!skillLevel) missing.push('a skill level');
    if (missing.length > 0) {
      setError(`Please choose ${missing.join(', ')} before creating the match.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const fmt = GAME_FORMATS.find(f => f.id === formatId);
      const newMatch = await createMatch({
        title: title.trim(),
        court: selectedCourt.name,
        locationCategory: selectedCourt.category,
        format: fmt ? fmt.label : '5v5 Full-court',
        maxPlayers: Number(maxPlayers) || 10,
        date: date.trim(),
        time: time.trim(),
        skillLevel,
        notes,
        isPrivate
      });

      if (onCreated) onCreated(newMatch);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create match.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-category">Host a Pickup Match</span>
            <h2 className="modal-title">Set Up Game</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        {error && <div className="modal-error-banner">{error}</div>}

        <form onSubmit={handleSubmit} className="create-match-form">
          {/* Match Title */}
          <div className="form-group">
            <label className="form-label">Game Title *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Wooden Evening 5s / Hitch Sunday 3v3"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              required
            />
          </div>

          {/* Court Selection */}
          <div className="form-group">
            <label className="form-label">UCLA Court Location *</label>
            <select
              className="form-select"
              value={courtId}
              onChange={(e) => {
                setCourtId(e.target.value);
                setError('');
              }}
              required
            >
              <option value="" disabled>Select a UCLA court</option>
              {UCLA_COURTS.map((court) => (
                <option key={court.id} value={court.id}>
                  {court.name} ({court.type})
                </option>
              ))}
            </select>
            {selectedCourt && <p className="form-helper">{selectedCourt.description}</p>}
          </div>

          {/* Game Format & Max Players */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Game Format *</label>
              <select
                className="form-select"
                value={formatId}
                onChange={(e) => handleFormatChange(e.target.value)}
              >
                {GAME_FORMATS.map((fmt) => (
                  <option key={fmt.id} value={fmt.id}>
                    {fmt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Max Players *</label>
              <input
                type="number"
                min="2"
                max="24"
                className="form-input"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="text"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g. Today, Tomorrow, or Nov 17"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Time Window *</label>
              <input
                type="text"
                className="form-input"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 6:00 PM - 8:00 PM"
                required
              />
            </div>
          </div>

          {/* Skill Level */}
          <div className="form-group">
            <label className="form-label">Target Skill Level *</label>
            <select
              className="form-select"
              value={skillLevel}
              onChange={(e) => {
                setSkillLevel(e.target.value);
                setError('');
              }}
              required
            >
              <option value="" disabled>Select a skill level</option>
              {SKILL_LEVELS.map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>

          {/* Host Notes / Rules */}
          <div className="form-group">
            <label className="form-label">Game Notes / Jersey Colors (Optional)</label>
            <textarea
              className="form-textarea"
              rows="2"
              placeholder="e.g. Bring dark and light shirts. Playing to 15 by 1s and 2s."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Privacy Toggle */}
          <div className="checkbox-row">
            <input
              type="checkbox"
              id="private-match"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
            />
            <label htmlFor="private-match">
              Private match (Only invited friends or players with link can view)
            </label>
          </div>

          {/* Actions */}
          <div className="modal-actions-bar">
            <button type="submit" className="btn btn-gold" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Match'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

