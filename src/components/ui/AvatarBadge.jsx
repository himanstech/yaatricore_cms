import './AvatarBadge.css';
import { getInitials } from '@/utils/formatters';

export default function AvatarBadge({ name, avatarUrl, avatarType = 'male', size = 'md' }) {
  const sizeClass = size === 'sm' ? 'avatar--sm' : size === 'lg' ? 'avatar--lg' : 'avatar--md';

  if (avatarUrl) {
    return (
      <div className={`avatar ${sizeClass}`} title={name}>
        <img src={avatarUrl} alt={name} />
      </div>
    );
  }

  const toneClass = avatarType === 'female' ? 'avatar--female' : 'avatar--male';
  return (
    <div className={`avatar ${sizeClass} ${toneClass}`} title={name}>
      <span>{getInitials(name)}</span>
    </div>
  );
}
