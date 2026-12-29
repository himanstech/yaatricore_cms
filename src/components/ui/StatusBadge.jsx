import './StatusBadge.css';
const STATUS_MAP = {
  Live: 'badge--success',
  Published: 'badge--success',
  Paid: 'badge--success',
  Active: 'badge--success',
  Resolved: 'badge--success',
  Pending: 'badge--warning',
  'In Progress': 'badge--warning',
  'Cancel Requested': 'badge--warning',
  'Sold Out': 'badge--warning',
  Cancelled: 'badge--danger',
  Open: 'badge--danger',
  Refunded: 'badge--danger',
  New: 'badge--pink',
  Draft: 'badge--neutral',
  Closed: 'badge--neutral',
};

export function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || 'badge--neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function SupportTypeBadge({ type }) {
  const cls = type === 'Complaint' ? 'badge--pink' : 'badge--blue';
  return <span className={`badge badge--sm ${cls}`}>{type}</span>;
}

export default StatusBadge;
