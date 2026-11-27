import { useState } from 'react';
import { useHoops } from '../context/HoopsContext';
import { UCLA_COURTS, GAME_FORMATS, SKILL_LEVELS } from '../data/uclaCourts';

function todayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "18:30" -> "6:30 PM"
function formatClock(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export default function CreateMatchModal({ onClose, onCreated }) {
  const { createMatch } = useHoops();

  const [courtId, setCourtId] = useState('');
  const [title, setTitle] = useState('');
  const [formatId, setFormatId] = useState(GAME_FORMATS[0].id);
  const [maxPlayers, setMaxPlayers] = useState(GAME_FORMATS[0].defaultMaxPlayers);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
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
    if (!date || !startTime || !endTime) missing.push('a date, start time, and end time');
    if (!skillLevel) missing.push('a skill level');
    if (missing.length > 0) {
      setError(`Please choose ${missing.join(', ')} before creating the match.`);
      return;
    }

    // Built from local date/time fields, so this is the user's local time
    const start = new Date(`${date}T${startTime}`);
    if (start.getTime() <= Date.now()) {
      setError('The game must start in the future.');
      return;
    }
    if (endTime <= startTime) {
      setError('The end time must be after the start time.');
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
        date: start.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
        time: `${formatClock(startTime)} - ${formatClock(endTime)}`,
        startsAt: start.toISOString(),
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
                type="date"
                className="form-input"
                value={date}
                min={todayString()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input
                type="time"
                className="form-input"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input
                type="time"
                className="form-input"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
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

