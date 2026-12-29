import './KpiCard.css';
export default function KpiCard({ label, value, sub, tone = 'muted' }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card__label">{label}</div>
      <div className="kpi-card__value">{value}</div>
      <div className={`kpi-card__sub tone-${tone}`}>{sub}</div>
    </div>
  );
}
