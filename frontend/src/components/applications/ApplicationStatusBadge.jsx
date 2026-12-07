const STATUS_COLORS = {
  Pending: { background: '#FFE2B8', color: '#7A4100' },
  Accepted: { background: 'var(--color-lime)', color: 'var(--color-ink)' },
  Rejected: { background: '#FDECEC', color: 'var(--color-danger)' },
  Withdrawn: { background: '#E6E8EE', color: 'var(--color-muted)' },
};

export default function ApplicationStatusBadge({ status }) {
  return (
    <span className="badge" style={STATUS_COLORS[status] || STATUS_COLORS.Pending}>
      {status}
    </span>
  );
}
