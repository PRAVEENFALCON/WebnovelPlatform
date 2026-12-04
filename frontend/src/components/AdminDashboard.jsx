import { useEffect, useState } from 'react'
import api from '../services/api'

function AdminDashboard({ onNovelsChange }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [activeTab, setActiveTab] = useState('authors')
  const [searchQuery, setSearchQuery] = useState('')
  const [auditFilter, setAuditFilter] = useState('ALL')

  const refreshOverview = async () => {
    try {
      const response = await api.get('/admin/overview')
      setOverview(response.data)
      setIsError(false)
    } catch (error) {
      console.error('Error loading admin overview:', error)
      setMessage(
        error.response?.data?.message || 'Unable to load admin dashboard data.'
      )
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((response) => {
        setOverview(response.data)
        setIsError(false)
      })
      .catch((error) => {
        console.error('Error loading admin overview:', error)
        setMessage(
          error.response?.data?.message || 'Unable to load admin dashboard data.'
        )
        setIsError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const isLocked = (user) => Boolean(user.isLocked)

  const handleToggleUserStatus = async (user) => {
    const actionLabel = user.isActive ? 'suspend' : 'activate'
    if (
      !window.confirm(`Are you sure you want to ${actionLabel} "${user.username}"?`)
    ) {
      return
    }

    try {
      const response = await api.patch(`/admin/users/${user._id}/status`, {
        isActive: !user.isActive
      })
      setMessage(response.data.message)
      setIsError(false)
      await refreshOverview()
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to update account status.'
      )
      setIsError(true)
    }
  }

  const handleChangeUserRole = async (user, nextRole) => {
    if (
      !window.confirm(
        `Change "${user.username}" role from ${user.role} to ${nextRole}?`
      )
    ) {
      return
    }

    try {
      const response = await api.patch(`/admin/users/${user._id}/role`, {
        role: nextRole
      })
      setMessage(response.data.message)
      setIsError(false)
      await refreshOverview()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to update user role.')
      setIsError(true)
    }
  }

  const handleUnlockUser = async (user) => {
    try {
      const response = await api.patch(`/admin/users/${user._id}/unlock`)
      setMessage(response.data.message)
      setIsError(false)
      await refreshOverview()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to unlock account.')
      setIsError(true)
    }
  }

  const handleToggleNovelPublication = async (novel) => {
    const nextStatus =
      novel.publicationStatus === 'Published' ? 'Draft' : 'Published'

    try {
      const response = await api.patch(
        `/admin/novels/${novel._id}/publication-status`,
        { publicationStatus: nextStatus }
      )
      setMessage(response.data.message)
      setIsError(false)
      await refreshOverview()
      onNovelsChange?.()
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to update publication status.'
      )
      setIsError(true)
    }
  }

  const handleDeleteNovel = async (novel) => {
    if (
      !window.confirm(
        `Delete "${novel.title}" and all of its chapters? This cannot be undone.`
      )
    ) {
      return
    }

    try {
      const response = await api.delete(`/admin/novels/${novel._id}`)
      setMessage(response.data.message)
      setIsError(false)
      await refreshOverview()
      onNovelsChange?.()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to delete novel.')
      setIsError(true)
    }
  }

  const stats = overview?.stats || {
    totalAuthors: 0,
    activeAuthors: 0,
    totalReaders: 0,
    activeReaders: 0,
    totalNovels: 0,
    publishedNovels: 0,
    draftNovels: 0,
    totalChapters: 0,
    publishedChapters: 0,
    totalBookmarks: 0
  }

  const query = searchQuery.trim().toLowerCase()

  const filteredAuthors = (overview?.authors || []).filter((author) => {
    if (!query) return true
    return (
      author.username.toLowerCase().includes(query) ||
      author.email.toLowerCase().includes(query) ||
      author.books.some((book) => book.title.toLowerCase().includes(query))
    )
  })

  const filteredReaders = (overview?.readers || []).filter((reader) => {
    if (!query) return true
    return (
      reader.username.toLowerCase().includes(query) ||
      reader.email.toLowerCase().includes(query)
    )
  })

  const filteredNovels = (overview?.novels || []).filter((novel) => {
    if (!query) return true
    return (
      novel.title.toLowerCase().includes(query) ||
      (novel.author?.username || '').toLowerCase().includes(query) ||
      (novel.genres || []).some((g) => g.toLowerCase().includes(query))
    )
  })

  const auditLogs = overview?.auditLogs || []
  const filteredAuditLogs = auditLogs.filter((log) => {
    if (auditFilter !== 'ALL' && log.action !== auditFilter) {
      return false
    }
    if (!query) return true
    return (
      log.action.toLowerCase().includes(query) ||
      (log.actorEmail || '').toLowerCase().includes(query) ||
      (log.details || '').toLowerCase().includes(query) ||
      (log.ipAddress || '').toLowerCase().includes(query)
    )
  })

  const formatDate = (dateString) =>
    dateString ? new Date(dateString).toLocaleDateString() : '—'

  const formatDateTime = (dateString) =>
    dateString ? new Date(dateString).toLocaleString() : '—'

  const getAuditBadgeClass = (action) => {
    if (
      action.includes('BLOCKED') ||
      action.includes('LOCKED') ||
      action === 'LOGIN_FAILED'
    ) {
      return 'suspended'
    }
    if (action === 'LOGIN_SUCCESS' || action === 'REGISTER' || action === 'USER_UNLOCKED') {
      return 'active'
    }
    return 'draft'
  }

  return (
    <section className="admin-dashboard">
      <div className="admin-hero-banner">
        <div>
          <span className="admin-pill">ADMIN CONTROL CENTER</span>
          <h1>Platform Overview</h1>
          <p>
            Monitor authors, their published books, readers, account lockouts,
            and security audit logs across NovelVerse.
          </p>
        </div>

        <button
          className="admin-refresh-btn"
          onClick={() => {
            setLoading(true)
            setMessage('')
            refreshOverview()
          }}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh Data'}
        </button>
      </div>

      {message && (
        <p className={isError ? 'error-message' : 'admin-success-message'}>
          {message}
        </p>
      )}

      <div className="admin-stats-grid">
        <div className="admin-stat-card accent-amber">
          <span className="stat-label">AUTHORS</span>
          <h2>{stats.totalAuthors}</h2>
          <p>{stats.activeAuthors} active accounts</p>
        </div>

        <div className="admin-stat-card accent-teal">
          <span className="stat-label">READERS</span>
          <h2>{stats.totalReaders}</h2>
          <p>{stats.activeReaders} active accounts</p>
        </div>

        <div className="admin-stat-card accent-indigo">
          <span className="stat-label">TOTAL BOOKS</span>
          <h2>{stats.totalNovels}</h2>
          <p>
            {stats.publishedNovels} published · {stats.draftNovels} drafts
          </p>
        </div>

        <div className="admin-stat-card accent-emerald">
          <span className="stat-label">CHAPTERS &amp; SAVES</span>
          <h2>{stats.totalChapters}</h2>
          <p>
            {stats.publishedChapters} published · {stats.totalBookmarks} bookmarks
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'authors'}
            className={`admin-tab ${activeTab === 'authors' ? 'active' : ''}`}
            onClick={() => setActiveTab('authors')}
          >
            Authors &amp; Books ({filteredAuthors.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'readers'}
            className={`admin-tab ${activeTab === 'readers' ? 'active' : ''}`}
            onClick={() => setActiveTab('readers')}
          >
            Readers ({filteredReaders.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'novels'}
            className={`admin-tab ${activeTab === 'novels' ? 'active' : ''}`}
            onClick={() => setActiveTab('novels')}
          >
            All Novels ({filteredNovels.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            className={`admin-tab ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            Audit Trail ({filteredAuditLogs.length})
          </button>
        </div>

        <input
          type="search"
          className="admin-search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search author, reader, book, or event..."
        />
      </div>

      {loading && !overview && (
        <p className="loading-message">Loading platform analytics...</p>
      )}

      {!loading && activeTab === 'authors' && (
        <div className="admin-panel">
          {filteredAuthors.length === 0 ? (
            <p className="empty-message">No matching authors found.</p>
          ) : (
            <div className="admin-authors-list">
              {filteredAuthors.map((author) => (
                <div className="admin-author-card" key={author._id}>
                  <div className="admin-author-header">
                    <div>
                      <div className="admin-user-title">
                        <h3>{author.username}</h3>
                        <span
                          className={`status-badge ${
                            author.isActive ? 'active' : 'suspended'
                          }`}
                        >
                          {author.isActive ? 'Active' : 'Suspended'}
                        </span>
                        {isLocked(author) && (
                          <span className="status-badge locked">Locked</span>
                        )}
                      </div>
                      <p className="admin-meta">
                        {author.email} · Joined {formatDate(author.createdAt)} ·{' '}
                        <strong>{author.bookCount}</strong>{' '}
                        {author.bookCount === 1 ? 'book' : 'books'} (
                        {author.publishedBookCount} published)
                      </p>
                    </div>

                    <div className="admin-row-actions">
                      {isLocked(author) && (
                        <button
                          type="button"
                          className="admin-action-btn ok"
                          onClick={() => handleUnlockUser(author)}
                        >
                          Unlock
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => handleChangeUserRole(author, 'reader')}
                      >
                        Make Reader
                      </button>
                      <button
                        type="button"
                        className={`admin-action-btn ${
                          author.isActive ? 'warn' : 'ok'
                        }`}
                        onClick={() => handleToggleUserStatus(author)}
                      >
                        {author.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </div>
                  </div>

                  {author.books.length === 0 ? (
                    <p className="admin-no-books">
                      This author has not created any books yet.
                    </p>
                  ) : (
                    <div className="admin-books-table">
                      {author.books.map((book) => (
                        <div className="admin-book-row" key={book._id}>
                          <div className="admin-book-info">
                            <strong>{book.title}</strong>
                            <span>
                              {book.genres?.length
                                ? book.genres.join(', ')
                                : 'No genres'}{' '}
                              · {book.novelStatus} · {book.totalChapters}{' '}
                              chapters ({book.publishedChapters} live)
                            </span>
                          </div>

                          <div className="admin-book-controls">
                            <span
                              className={`status-badge ${
                                book.publicationStatus === 'Published'
                                  ? 'published'
                                  : 'draft'
                              }`}
                            >
                              {book.publicationStatus}
                            </span>

                            <button
                              type="button"
                              className="admin-action-btn"
                              onClick={() => handleToggleNovelPublication(book)}
                            >
                              {book.publicationStatus === 'Published'
                                ? 'Unpublish'
                                : 'Publish'}
                            </button>

                            <button
                              type="button"
                              className="delete-btn"
                              onClick={() => handleDeleteNovel(book)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === 'readers' && (
        <div className="admin-panel">
          {filteredReaders.length === 0 ? (
            <p className="empty-message">No matching readers found.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReaders.map((reader) => (
                    <tr key={reader._id}>
                      <td>
                        <strong>{reader.username}</strong>
                      </td>
                      <td>{reader.email}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            reader.isActive ? 'active' : 'suspended'
                          }`}
                        >
                          {reader.isActive ? 'Active' : 'Suspended'}
                        </span>
                        {isLocked(reader) && (
                          <span className="status-badge locked">Locked</span>
                        )}
                      </td>
                      <td>{formatDate(reader.createdAt)}</td>
                      <td>
                        <div className="admin-row-actions">
                          {isLocked(reader) && (
                            <button
                              type="button"
                              className="admin-action-btn ok"
                              onClick={() => handleUnlockUser(reader)}
                            >
                              Unlock
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() =>
                              handleChangeUserRole(reader, 'author')
                            }
                          >
                            Promote to Author
                          </button>
                          <button
                            type="button"
                            className={`admin-action-btn ${
                              reader.isActive ? 'warn' : 'ok'
                            }`}
                            onClick={() => handleToggleUserStatus(reader)}
                          >
                            {reader.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === 'novels' && (
        <div className="admin-panel">
          {filteredNovels.length === 0 ? (
            <p className="empty-message">No novels found.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Chapters</th>
                    <th>Story Status</th>
                    <th>Visibility</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNovels.map((novel) => (
                    <tr key={novel._id}>
                      <td>
                        <strong>{novel.title}</strong>
                      </td>
                      <td>{novel.author?.username || 'Unknown'}</td>
                      <td>
                        {novel.totalChapters} ({novel.publishedChapters} live)
                      </td>
                      <td>{novel.novelStatus}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            novel.publicationStatus === 'Published'
                              ? 'published'
                              : 'draft'
                          }`}
                        >
                          {novel.publicationStatus}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() => handleToggleNovelPublication(novel)}
                          >
                            {novel.publicationStatus === 'Published'
                              ? 'Unpublish'
                              : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="delete-btn"
                            onClick={() => handleDeleteNovel(novel)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === 'audit' && (
        <div className="admin-panel">
          <div className="audit-filter-bar">
            <label htmlFor="audit-action-filter">Filter by Event:</label>
            <select
              id="audit-action-filter"
              className="audit-select"
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
            >
              <option value="ALL">All Events</option>
              <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
              <option value="LOGIN_FAILED">LOGIN_FAILED</option>
              <option value="LOGIN_LOCKED">LOGIN_LOCKED</option>
              <option value="REGISTER">REGISTER</option>
              <option value="LOGOUT">LOGOUT</option>
              <option value="CSRF_BLOCKED">CSRF_BLOCKED</option>
              <option value="NOSQL_INJECTION_BLOCKED">NOSQL_INJECTION_BLOCKED</option>
              <option value="RBAC_BLOCKED">RBAC_BLOCKED</option>
              <option value="IDOR_ATTEMPT_BLOCKED">IDOR_ATTEMPT_BLOCKED</option>
              <option value="USER_UNLOCKED">USER_UNLOCKED</option>
              <option value="USER_STATUS_CHANGED">USER_STATUS_CHANGED</option>
              <option value="USER_ROLE_CHANGED">USER_ROLE_CHANGED</option>
              <option value="NOVEL_MODERATED">NOVEL_MODERATED</option>
              <option value="NOVEL_DELETED_BY_ADMIN">NOVEL_DELETED_BY_ADMIN</option>
            </select>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <p className="empty-message">No audit events recorded yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Event</th>
                    <th>User / Email</th>
                    <th>IP Address</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditLogs.map((log) => (
                    <tr key={log._id}>
                      <td>{formatDateTime(log.createdAt)}</td>
                      <td>
                        <span
                          className={`status-badge ${getAuditBadgeClass(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td>{log.actorEmail || '—'}</td>
                      <td>{log.ipAddress || '—'}</td>
                      <td>{log.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default AdminDashboard
