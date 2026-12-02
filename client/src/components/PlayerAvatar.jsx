export default function PlayerAvatar({ user, size = 'md' }) {
  const name = user?.name || '?';
  const avatar = user?.avatar || '';
  const isImage = avatar.startsWith('data:image/');
  const sizeClass = size === 'lg' ? 'avatar-lg' : 'avatar-md';

  if (isImage) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`player-avatar-img ${sizeClass}`}
      />
    );
  }

  return (
    <div className={`friend-avatar-badge ${sizeClass}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
