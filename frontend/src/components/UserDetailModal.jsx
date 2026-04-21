import { useEffect } from 'react';

/** Returns two-letter initials from a first and last name. */
function initials(first, last) {
  return `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();
}

/** Formats an ISO string into a long, readable date+time. */
function fmtFull(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/**
 * UserDetailModal
 * Overlays a glass card with all fields for a single user.
 *
 * Props:
 *   user     — the registration object to display
 *   onClose  — called when the user dismisses the modal
 *   onDelete — called with the user's id when the delete button is clicked
 */
export default function UserDetailModal({ user, onClose, onDelete }) {

  // Close the modal when the user presses Escape — standard accessible behaviour.
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // Prevent page scroll while modal is open.
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // All fields displayed as rows inside the modal body.
  const fields = [
    { icon: '📱', label: 'Phone',      value: user.phone    || '—' },
    { icon: '🌍', label: 'Country',    value: user.country  || '—' },
    { icon: '💡', label: 'Source',     value: user.source   || '—' },
    { icon: '📅', label: 'Registered', value: fmtFull(user.created_at) },
    { icon: '🔑', label: 'Record ID',  value: `#${user.id}` },
  ];

  return (
    // Clicking the dark backdrop (outside the card) closes the modal.
    <div className="modal-backdrop" onClick={onClose}>

      {/* stopPropagation prevents a click inside the card from bubbling to the backdrop. */}
      <div className="modal-card glass-card" onClick={e => e.stopPropagation()}>

        <button className="modal-close" onClick={onClose} title="Close">✕</button>

        {/* Header — large avatar + name + email */}
        <div className="modal-header">
          <div className="modal-avatar">
            {initials(user.first_name, user.last_name)}
          </div>
          <div>
            <h2 className="modal-name">{user.first_name} {user.last_name}</h2>
            <p className="modal-email-text">{user.email}</p>
          </div>
        </div>

        {/* Field rows */}
        <div className="modal-body">
          {fields.map(({ icon, label, value }) => (
            <div className="modal-field" key={label}>
              <span className="mf-icon">{icon}</span>
              <span className="mf-label">{label}</span>
              <span className="mf-value">{value}</span>
            </div>
          ))}
        </div>

        {/* Footer — destructive action kept visually subtle */}
        <div className="modal-footer">
          <button className="modal-del-btn" onClick={() => onDelete(user.id)}>
            Remove registration
          </button>
        </div>

      </div>
    </div>
  );
}
