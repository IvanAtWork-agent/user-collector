import { useState, useEffect, useMemo } from 'react';
import UserDetailModal from './UserDetailModal.jsx';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Returns two-letter initials from a first and last name. */
function initials(first, last) {
  return `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();
}

/** Formats an ISO date string into a short readable date, e.g. "Apr 17, 2026". */
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

/**
 * Converts the users array to a CSV string and triggers a file download.
 * Uses only browser built-ins — no library needed.
 */
function downloadCSV(users) {
  const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Country', 'Source', 'Registered'];

  const rows = users.map(u => [
    u.id,
    u.first_name,
    u.last_name,
    u.email,
    u.phone    ?? '',
    u.country  ?? '',
    u.source   ?? '',
    new Date(u.created_at).toLocaleString('en-US'),
  ]);

  // Wrap every cell in double-quotes and escape any existing quotes inside values.
  const csv = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  // Create a temporary anchor element, set it to download the Blob, click it,
  // then immediately clean up the object URL to free memory.
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), {
    href:     url,
    download: `nexus-registrations-${new Date().toISOString().split('T')[0]}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * UserDashboard
 * Fetches all registrations on mount, renders them in a searchable table.
 * Clicking a row opens a detail modal; the header has a CSV export button.
 */
export default function UserDashboard() {
  const [users,        setUsers]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [selectedUser, setSelectedUser] = useState(null); // drives the detail modal

  // Fetch on mount with AbortController so an unmount mid-request doesn't
  // call setState on a dead component.
  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/registrations', { signal: controller.signal })
      .then(r => r.json())
      .then(d => setUsers(d.data ?? []))
      .catch(err => { if (err.name !== 'AbortError') console.error('Fetch failed:', err); })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  /**
   * Confirms with the user, calls DELETE, updates local state, and closes the
   * modal if it was open. Returns true on success so callers can react.
   */
  const handleDelete = async (id) => {
    if (!window.confirm('Remove this registration?')) return false;
    try {
      const res = await fetch(`/api/registrations/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Server returned an error');
      setUsers(prev => prev.filter(u => u.id !== id));
      setSelectedUser(null); // close modal regardless of whether it was open
      return true;
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Could not delete the registration. Please try again.');
      return false;
    }
  };

  // Re-compute only when users or search text changes, not on every render.
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return users;
    return users.filter(u =>
      u.first_name.toLowerCase().includes(q) ||
      u.last_name.toLowerCase().includes(q)  ||
      u.email.toLowerCase().includes(q)      ||
      (u.country ?? '').toLowerCase().includes(q)
    );
  }, [users, search]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <>
      <div className="glass-card dash-wrap">

        {/* Header row: title, count badge, export button */}
        <div className="dash-top">
          <h2 className="dash-title">Registered Users</h2>
          <div className="dash-actions">
            <div className="stat-pill">
              <span>👥</span>
              <span>{users.length} {users.length === 1 ? 'person' : 'people'}</span>
            </div>
            {/* Export button — only shown when there's data to export */}
            {users.length > 0 && (
              <button className="export-btn" onClick={() => downloadCSV(users)} title="Download as CSV (opens in Excel)">
                <span>⬇</span> Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Search bar */}
        <div className="search-row">
          <div className="search-wrap">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              placeholder="Search by name, email or country…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table / empty / loading states */}
        {loading ? (
          <div className="loading">
            <div className="spinner" />
            <p>Loading registrations…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">{search ? '🔍' : '📭'}</div>
            <p className="empty-title">{search ? 'No results found' : 'No registrations yet'}</p>
            <p className="empty-sub">
              {search ? 'Try a different search term.' : 'Register the first user to see them here.'}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Country</th>
                  <th>Source</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => (
                  // Clicking a row opens the detail modal.
                  // The delete button stops propagation so it doesn't also open the modal.
                  <tr
                    key={u.id}
                    style={{ animationDelay: `${i * 0.04}s` }}
                    onClick={() => setSelectedUser(u)}
                    className="clickable-row"
                  >
                    <td>
                      <div className="u-cell">
                        <div className="u-avatar">{initials(u.first_name, u.last_name)}</div>
                        <div>
                          <div className="u-name">{u.first_name} {u.last_name}</div>
                          {u.phone && <div className="u-phone">{u.phone}</div>}
                        </div>
                      </div>
                    </td>
                    <td><span className="email-link">{u.email}</span></td>
                    <td>
                      {u.country
                        ? <span className="country-badge">🌍 {u.country}</span>
                        : <span style={{ color: 'var(--text-3)' }}>—</span>}
                    </td>
                    <td><span className="source-text">{u.source || '—'}</span></td>
                    <td><span className="date-text">{fmtDate(u.created_at)}</span></td>
                    <td>
                      <button
                        className="del-btn"
                        title="Remove registration"
                        onClick={e => { e.stopPropagation(); handleDelete(u.id); }}
                      >✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail modal — rendered outside the card so it can overlay the full screen */}
      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onDelete={handleDelete}
        />
      )}
    </>
  );
}
