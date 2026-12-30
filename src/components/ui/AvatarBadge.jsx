import './AvatarBadge.css';
import { Camera } from 'lucide-react';
import { getInitials } from '@/utils/formatters';

export default function AvatarBadge({
  name,
  avatarUrl,
  avatarType = 'male',
  size = 'md',
  onUpload,
}) {
  const sizeClass = size === 'sm' ? 'avatar--sm' : size === 'lg' ? 'avatar--lg' : 'avatar--md';
  const toneClass = avatarType === 'female' ? 'avatar--female' : 'avatar--male';

  const circle = avatarUrl ? (
    <div className={`avatar ${sizeClass}`} title={name}>
      <img src={avatarUrl} alt={name} />
    </div>
  ) : (
    <div className={`avatar ${sizeClass} ${toneClass}`} title={name}>
      <span>{getInitials(name)}</span>
    </div>
  );

  if (!onUpload) return circle;

  return (
    <label className="avatar-upload" title="Upload avatar" aria-label="Upload avatar">
      {circle}
      <span className="avatar-upload__badge">
        <Camera size={12} strokeWidth={2.3} />
      </span>
      <input type="file" accept="image/*" className="sr-only" onChange={onUpload} />
    </label>
  );
}
