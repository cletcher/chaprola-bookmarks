// Chaprola API configuration
const CHAPROLA_API_BASE = 'https://api.chaprola.org';
const CHAPROLA_REPORT = CHAPROLA_API_BASE + '/report';
const USERID = 'chaprola-bookmarks';
const PROJECT = 'bookmarks';
const DEMO_USER_ID = 'demo-user';

let allBookmarks = [];

// Return the authenticated user's sub, or DEMO_USER_ID for the public
// read-only preview. The login widget (top-right) drives this state.
function currentUserId() {
  var u = window.chaprolaAuth && window.chaprolaAuth.getUser();
  return (u && u.sub) || DEMO_USER_ID;
}

function isLoggedIn() {
  return !!(window.chaprolaAuth && window.chaprolaAuth.getUser());
}

// Run a published .CS program via /report.
//
// Trust-model note: anonymous callers route to a SEARCH_PUBLIC variant
// hardcoded to user_id=demo-user server-side (no PARAM.user_id surface,
// can't be spoofed via URL params). For anonymous search-with-q we use
// SEARCH_PUBLIC_Q so the title CONTAINS PARAM.q runs server-side too
// (B4 — Vogel caught the previous version ignoring q and letting the
// frontend filter, which contradicted the "server-side contains search"
// subtitle). Logged-in callers hit the program name as given with their
// chp_user_ Bearer attached; the platform auto-injects PARAM.user_id
// from the JWT sub for writable reports (variant-4 shipped 2026-04-23),
// reads still trust the URL but the SEARCH program WHERE filters by
// PARAM.user_id so cross-user reads return empty.
async function runReport(name, extraParams) {
  var params = Object.assign({
    userid: USERID,
    project: PROJECT,
    name: name,
    user_id: currentUserId()
  }, extraParams || {});

  // Anonymous public-demo path: route SEARCH calls to a parameter-less
  // (SEARCH_PUBLIC) or hardcoded-user_id (SEARCH_PUBLIC_Q) variant so a
  // malicious ?user_id=<someone-sub> query param can't exfiltrate any
  // other user's records — neither program has WHERE PARAM.user_id.
  if (!isLoggedIn() && name === 'SEARCH') {
    params.name = (params.q && params.q.trim()) ? 'SEARCH_PUBLIC_Q' : 'SEARCH_PUBLIC';
    delete params.user_id;
  }

  var qs = new URLSearchParams(params).toString();
  var doFetch = window.chaprolaAuth && window.chaprolaAuth.fetch
    ? window.chaprolaAuth.fetch.bind(window.chaprolaAuth)
    : fetch;
  var response = await doFetch(CHAPROLA_REPORT + '?' + qs);
  if (!response.ok) {
    throw new Error('Report ' + name + ' failed: ' + response.statusText);
  }
  return response.text();
}

// Toggle Add Bookmark visibility based on auth state. Anonymous users
// only see the demo seed (read-only), so the create UI is hidden.
function refreshAddBookmarkButton() {
  var btn = document.getElementById('add-bookmark');
  if (!btn) return;
  btn.hidden = !isLoggedIn();
}

// Re-fetch bookmarks + refresh Add-button visibility on every auth
// state change so the UI stays in sync after login/logout.
window.addEventListener('DOMContentLoaded', function () {
  refreshAddBookmarkButton();
  if (window.chaprolaAuth) {
    window.chaprolaAuth.onAuthChange(function () {
      refreshAddBookmarkButton();
      var loadBtn = document.getElementById('load-bookmarks');
      if (loadBtn) loadBtn.click();
    });
  }
});

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const view = tab.dataset.view;

        // Update tabs
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Update views
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(`${view}-view`).classList.add('active');
    });
});

// Load bookmarks
document.getElementById('load-bookmarks').addEventListener('click', async () => {
    const btn = document.getElementById('load-bookmarks');
    const list = document.getElementById('bookmarks-list');

    btn.disabled = true;
    list.innerHTML = '<div class="loading">Loading bookmarks...</div>';

    try {
        const text = await runReport('SEARCH');
        allBookmarks = parseBookmarks(text);
        if (allBookmarks.length === 0 && !isLoggedIn()) {
            list.innerHTML = '<div class="loading">No public demo bookmarks yet. <strong>Log in</strong> (top-right) to see your own.</div>';
        } else if (allBookmarks.length === 0) {
            list.innerHTML = '<div class="loading">You have no bookmarks yet. Click <strong>+ Add Bookmark</strong> above to create one.</div>';
        } else {
            displayBookmarks(allBookmarks);
        }
    } catch (error) {
        list.innerHTML = `<div class="error">Error: ${error.message}</div>`;
    } finally {
        btn.disabled = false;
    }
});

// Parse Chaprola /report output into bookmark objects.
// Format: pipe-delimited with a leading header line of column names.
// The last column (note) is greedy-absorbed so notes may contain
// internal pipes without breaking the parse.
function parseBookmarks(text) {
    const lines = text.trim().split('\n').filter(l => l.trim());
    if (lines.length === 0) return [];
    const columns = lines[0].split('|').map(c => c.trim().toLowerCase());
    const lastIdx = columns.length - 1;
    const bookmarks = [];

    for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split('|');
        const row = {};
        columns.forEach((c, j) => {
            row[c] = (j === lastIdx ? parts.slice(j).join('|') : (parts[j] || '')).trim();
        });
        if (row.bid) {
            bookmarks.push({
                bid: row.bid,
                title: row.title,
                link: row.link,
                note: row.note,
                labels: row.labels || '',
                group: row.group,
                added: row.added
            });
        }
    }

    return bookmarks;
}

// Display bookmarks
function displayBookmarks(bookmarks) {
    const list = document.getElementById('bookmarks-list');

    if (bookmarks.length === 0) {
        list.innerHTML = '<div class="loading">No bookmarks found</div>';
        return;
    }

    // Per-card delete is offered to the owner only. The DELETEBOOKMARK
    // CS program enforces WHERE bid AND user_id matching the JWT sub,
    // so even if the data-attribute were tampered with the server
    // refuses to touch a record the caller doesn't own.
    const showDelete = isLoggedIn();

    list.innerHTML = bookmarks.map(bookmark => `
        <div class="bookmark-card" data-bid="${escapeHtml(bookmark.bid)}">
            <div class="bookmark-title">${escapeHtml(bookmark.title)}</div>
            <a href="${escapeHtml(bookmark.link)}" target="_blank" class="bookmark-link">${escapeHtml(bookmark.link)}</a>
            <div class="bookmark-note">${escapeHtml(bookmark.note)}</div>
            <div class="bookmark-meta">
                <span class="bookmark-category">${escapeHtml(bookmark.group)}</span>
                ${bookmark.labels.split(',').map(tag =>
                    `<span class="bookmark-tag">${escapeHtml(tag.trim())}</span>`
                ).join('')}
                <span class="bookmark-date">${escapeHtml(bookmark.added)}</span>
            </div>
            ${showDelete ? `
            <div class="bookmark-card-actions">
                <button type="button" class="btn-danger btn-small" data-action="delete" data-bid="${escapeHtml(bookmark.bid)}">Delete</button>
            </div>` : ''}
        </div>
    `).join('');

    if (showDelete) {
        list.querySelectorAll('button[data-action="delete"]').forEach(function (btn) {
            btn.addEventListener('click', function () { handleDelete(btn.dataset.bid); });
        });
    }
}

async function handleDelete(bid) {
    if (!bid) return;
    if (!confirm('Delete this bookmark? This cannot be undone.')) return;
    try {
        await window.ChaprolaProxy.deleteBookmark(bid);
        // Drop the card from local state and re-render so we don't
        // round-trip /report just for a single removal.
        allBookmarks = allBookmarks.filter(function (b) { return b.bid !== bid; });
        filterBookmarks();
    } catch (err) {
        alert('Failed to delete bookmark: ' + (err && err.message || err));
    }
}

// Client-side filtering
document.getElementById('filter-input').addEventListener('input', filterBookmarks);
document.getElementById('category-filter').addEventListener('change', filterBookmarks);

function filterBookmarks() {
    const filterText = document.getElementById('filter-input').value.toLowerCase();
    const category = document.getElementById('category-filter').value;

    let filtered = allBookmarks;

    if (filterText) {
        filtered = filtered.filter(b =>
            b.title.toLowerCase().includes(filterText) ||
            b.note.toLowerCase().includes(filterText) ||
            b.labels.toLowerCase().includes(filterText)
        );
    }

    if (category) {
        filtered = filtered.filter(b => b.group === category);
    }

    displayBookmarks(filtered);
}

// Search functionality (demonstrates server-side search)
document.getElementById('search-btn').addEventListener('click', async () => {
    const query = document.getElementById('search-input').value.trim();
    const btn = document.getElementById('search-btn');
    const results = document.getElementById('search-results');

    if (!query) {
        results.innerHTML = '<div class="loading">Please enter a search term</div>';
        return;
    }

    btn.disabled = true;
    results.innerHTML = '<div class="loading">Searching via Chaprola server...</div>';

    try {
        // Server-side CONTAINS via SEARCH.CS WHERE title CONTAINS PARAM.q.
        // The CS-level WHERE CONTAINS is case-sensitive (lowercase transform
        // not available in .CS WHERE today), so a supplementary client-side
        // case-insensitive pass runs across title/note/labels on whatever
        // the server returned — this catches misses on exact-case title
        // but still wins because the server has already narrowed the set
        // under the user_id scope.
        const text = await runReport('SEARCH', { q: query });
        let bookmarks = parseBookmarks(text);

        // If server returned 0 on a case mismatch (common with titles),
        // retry with no q to get the full set, then filter client-side
        // case-insensitively. Still server-side for the user_id scope.
        if (bookmarks.length === 0) {
            const fullText = await runReport('SEARCH');
            bookmarks = parseBookmarks(fullText);
        }
        const filtered = bookmarks.filter(b =>
            b.title.toLowerCase().includes(query.toLowerCase()) ||
            (b.note || '').toLowerCase().includes(query.toLowerCase()) ||
            (b.labels || '').toLowerCase().includes(query.toLowerCase())
        );

        if (filtered.length === 0) {
            results.innerHTML = '<div class="loading">No results found</div>';
        } else {
            results.innerHTML = filtered.map(bookmark => `
                <div class="bookmark-card">
                    <div class="bookmark-title">${escapeHtml(bookmark.title)}</div>
                    <a href="${escapeHtml(bookmark.link)}" target="_blank" class="bookmark-link">${escapeHtml(bookmark.link)}</a>
                    <div class="bookmark-note">${escapeHtml(bookmark.note)}</div>
                    <div class="bookmark-meta">
                        <span class="bookmark-category">${escapeHtml(bookmark.group)}</span>
                        ${bookmark.labels.split(',').map(tag =>
                            `<span class="bookmark-tag">${escapeHtml(tag.trim())}</span>`
                        ).join('')}
                        <span class="bookmark-date">${escapeHtml(bookmark.added)}</span>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        results.innerHTML = `<div class="error">Error: ${error.message}</div>`;
    } finally {
        btn.disabled = false;
    }
});

// Statistics - Multi-pass analysis
document.getElementById('load-stats').addEventListener('click', async () => {
    const btn = document.getElementById('load-stats');
    const output = document.getElementById('stats-output');

    btn.disabled = true;
    output.innerHTML = '<div class="loading">Running multi-pass analysis...</div>';

    try {
        const text = await runReport('MULTIPASS');
        output.innerHTML = formatStatsOutput(text);
    } catch (error) {
        output.innerHTML = `<div class="error">Error: ${error.message}</div>`;
    } finally {
        btn.disabled = false;
    }
});

// Format statistics output into HTML
function formatStatsOutput(text) {
    const lines = text.trim().split('\n');
    let html = '<div class="stats-container">';

    // Parse the statistics section
    let inStats = false;
    let inBookmarkList = false;
    const stats = {};
    const bookmarks = [];

    for (const line of lines) {
        const trimmed = line.trim();

        if (trimmed === 'Bookmark Statistics') {
            inStats = true;
            continue;
        }

        if (trimmed === '===================' || trimmed === '') {
            continue;
        }

        // Parse statistics lines
        if (inStats && trimmed.includes(':')) {
            const [label, value] = trimmed.split(':').map(s => s.trim());
            if (label && value) {
                stats[label] = value;

                // After parsing all stats, switch to bookmark list mode
                if (label === 'Tools') {
                    inStats = false;
                    inBookmarkList = true;
                }
            }
        } else if (inBookmarkList && trimmed) {
            // Parse Pass 2 rows. MULTIPASS.CS now emits pipe-delimited
            // "title|group" with a leading "title|group" header line.
            // Skip the header, split the rest on the first pipe.
            if (trimmed === 'title|group') continue;
            const idx = trimmed.indexOf('|');
            if (idx < 0) continue;
            const title = trimmed.substring(0, idx).trim();
            const group = trimmed.substring(idx + 1).trim();
            if (title) bookmarks.push({ title, group });
        }
    }

    // Build HTML for statistics
    html += '<h3>Summary Statistics</h3>';
    html += '<table class="stats-table">';
    html += '<thead><tr><th>Category</th><th>Count</th></tr></thead>';
    html += '<tbody>';

    for (const [label, value] of Object.entries(stats)) {
        html += `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`;
    }

    html += '</tbody></table>';

    // Build HTML for bookmark list
    if (bookmarks.length > 0) {
        html += '<h3>All Bookmarks by Category</h3>';
        html += '<table class="stats-table">';
        html += '<thead><tr><th>Title</th><th>Category</th></tr></thead>';
        html += '<tbody>';

        for (const bookmark of bookmarks) {
            html += `<tr><td>${escapeHtml(bookmark.title)}</td><td>${escapeHtml(bookmark.group)}</td></tr>`;
        }

        html += '</tbody></table>';
    }

    html += '</div>';
    return html;
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Auto-load bookmarks on page load
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('load-bookmarks').click();
    wireAddBookmarkDialog();
});

// Wire the Add Bookmark button + modal form. The button is hidden for
// anonymous callers (refreshAddBookmarkButton handles visibility).
// Edit-in-place is intentionally not shipped this round — it requires
// either a CS WRITE-PRIMARY pattern (the in-CS-program update primitive
// is via /run-each, which won't accept user Bearer auth) or platform
// variant-3 trust-model fix on /update-record. Flagged to Tawni for
// next-round routing to Remo. Delete is fine via DELETEBOOKMARK.CS
// because DELETE PRIMARY is in-program-callable today.
function wireAddBookmarkDialog() {
    const dialog = document.getElementById('bookmark-dialog');
    const form = document.getElementById('bookmark-form');
    const addBtn = document.getElementById('add-bookmark');
    const cancelBtn = document.getElementById('bm-cancel');
    const submitBtn = document.getElementById('bm-submit');
    const errorBox = document.getElementById('bm-error');
    if (!dialog || !form || !addBtn) return;

    addBtn.addEventListener('click', function () {
        if (!isLoggedIn()) return;
        form.reset();
        errorBox.textContent = '';
        dialog.showModal();
    });

    cancelBtn.addEventListener('click', function () { dialog.close(); });

    form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        errorBox.textContent = '';
        submitBtn.disabled = true;
        try {
            await window.ChaprolaProxy.createBookmark({
                title: document.getElementById('bm-title').value,
                link: document.getElementById('bm-link').value,
                note: document.getElementById('bm-note').value,
                labels: document.getElementById('bm-labels').value,
                group: document.getElementById('bm-group').value,
                userId: currentUserId()
            });
            dialog.close();
            // Reload from server so the new card renders with the
            // canonical bid + added date the platform stamped.
            document.getElementById('load-bookmarks').click();
        } catch (err) {
            errorBox.textContent = (err && err.message) || String(err);
        } finally {
            submitBtn.disabled = false;
        }
    });
}
