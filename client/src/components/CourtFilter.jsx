import { UCLA_COURTS } from '../data/uclaCourts';

export default function CourtFilter({
  selectedCategory,
  onSelectCategory,
  selectedCourt,
  onSelectCourt,
  searchQuery,
  onSearchChange,
  openOnly,
  onToggleOpenOnly
}) {
  const categories = [
    'All Courts',
    'John Wooden Center',
    'Hitch Courts',
    'SAC Gym',
    'Sunset Rec'
  ];

  const categoryCourts = selectedCategory === 'All Courts'
    ? []
    : UCLA_COURTS.filter((c) => c.category === selectedCategory);

  return (
    <div className="filter-section">
      <div className="filter-header">
        <div className="search-bar">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by match title, court, or host..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button className="clear-search-btn" onClick={() => onSearchChange('')}>✕</button>
          )}
        </div>

        <label className="checkbox-filter">
          <input
            type="checkbox"
            checked={openOnly}
            onChange={(e) => onToggleOpenOnly(e.target.checked)}
          />
          <span>Open spots only</span>
        </label>
      </div>

      <div className="category-pills">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`pill-button ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => onSelectCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {categoryCourts.length > 1 && (
        <div className="sub-court-pills">
          <span className="sub-court-label">Specific Court:</span>
          <button
            className={`pill-button pill-sm ${selectedCourt === 'All' ? 'active' : ''}`}
            onClick={() => onSelectCourt('All')}
          >
            All ({categoryCourts.length})
          </button>
          {categoryCourts.map((court) => (
            <button
              key={court.id}
              className={`pill-button pill-sm ${selectedCourt === court.name ? 'active' : ''}`}
              onClick={() => onSelectCourt(court.name)}
            >
              {court.shortLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
