import { useCallback, useEffect, useState } from 'react'
import api from '../services/api'

function AdminDashboard({ onNovelsChange }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [activeTab, setActiveTab] = useState('authors')
  const [searchQuery, setSearchQuery] = useState('')
  const [busyKey, setBusyKey] = useState('')

  const fetchOverview = useCallback(async () => {
    try {
      const response = await api.get('/admin/overview')
      setOverview(response.data)
      setIsError(false)
    } catch (error) {
      console.error('Error loading admin overview:', error)
      setMessage(
        error.response?.data?.message ||
          'Unable to load admin dashboard data.'
      )
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const loadInitial = async () => {
      try {
        const response = await api.get('/admin/overview')
        if (!active) return
        setOverview(response.data)
        setIsError(false)
      } catch (error) {
        if (!active) return
        console.error('Error loading admin overview:', error)
        setMessage(
          error.response?.data?.message ||
            'Unable to load admin dashboard data.'
        )
        setIsError(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadInitial()

    return () => {
      active = false
    }
  }, [])

  const handleRefresh = async () => {
    setLoading(true)
    setMessage('')
    await fetchOverview()
  }

  const handleToggleUserStatus = async (user) => {
    const actionLabel = user.isActive ? 'suspend' : 'activate'
    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} "${user.username}"?`
    )
    if (!confirmed) return

    try {
      setBusyKey(`status-${user._id}`)
      const response = await api.patch(`/admin/users/${user._id}/status`, {
        isActive: !user.isActive,
      })
      setMessage(response.data.message)
      setIsError(false)
      await fetchOverview()
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to update account status.'
      )
      setIsError(true)
    } finally {
      setBusyKey('')
    }
  }

  const handleChangeUserRole = async (user, nextRole) => {
    const confirmed = window.confirm(
      `Change "${user.username}" role from ${user.role} to ${nextRole}?`
    )
    if (!confirmed) return

    try {
      setBusyKey(`role-${user._id}`)
      const response = await api.patch(`/admin/users/${user._id}/role`, {
        role: nextRole,
      })
      setMessage(response.data.message)
      setIsError(false)
      await fetchOverview()
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to update user role.'
      )
      setIsError(true)
    } finally {
      setBusyKey('')
    }
  }

  const handleToggleNovelPublication = async (novel) => {
    const nextStatus =
      novel.publicationStatus === 'Published' ? 'Draft' : 'Published'

    try {
      setBusyKey(`pub-${novel._id}`)
      const response = await api.patch(
        `/admin/novels/${novel._id}/publication-status`,
        { publicationStatus: nextStatus }
      )
      setMessage(response.data.message)
      setIsError(false)
      await fetchOverview()
      onNovelsChange?.()
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to update publication status.'
      )
      setIsError(true)
    } finally {
      setBusyKey('')
    }
  }

  const handleDeleteNovel = async (novel) => {
    const confirmed = window.confirm(
      `Delete "${novel.title}" and all of its chapters? This cannot be undone.`
    )
    if (!confirmed) return

    try {
      setBusyKey(`del-${novel._id}`)
      const response = await api.delete(`/admin/novels/${novel._id}`)
      setMessage(response.data.message)
      setIsError(false)
      await fetchOverview()
      onNovelsChange?.()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to delete novel.')
      setIsError(true)
    } finally {
      setBusyKey('')
    }
  }

  const stats = overview?.stats || {
    totalAuthors: 0,
    activeAuthors: 0,
    totalReaders: 0,
    activeReaders: 0,
    totalAdmins: 0,
    totalNovels: 0,
    publishedNovels: 0,
    draftNovels: 0,
    totalChapters: 0,
    publishedChapters: 0,
    totalBookmarks: 0,
  }

  const query = searchQuery.trim().toLowerCase()

  const filteredAuthors = (overview?.authors || []).filter((author) => {
    if (!query) return true
    const matchesAuthor =
      author.username.toLowerCase().includes(query) ||
      author.email.toLowerCase().includes(query)
    const matchesBook = author.books.some((book) =>
      book.title.toLowerCase().includes(query)
    )
    return matchesAuthor || matchesBook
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

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <section className="admin-dashboard">
      <div className="admin-hero-banner">
        <div>
          <span className="admin-pill">ADMIN CONTROL CENTER</span>
          <h1>Platform Overview</h1>
          <p>
            Monitor authors, their published books, readers, and content health
            across NovelVerse.
          </p>
        </div>

        <button
          className="admin-refresh-btn"
          onClick={handleRefresh}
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
            {stats.publishedChapters} published · {stats.totalBookmarks}{' '}
            bookmarks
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
        </div>

        <input
          type="search"
          className="admin-search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search author, reader, or book title..."
        />
      </div>

      {loading && !overview ? (
        <p className="loading-message">Loading platform analytics...</p>
      ) : null}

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
                      </div>
                      <p className="admin-meta">
                        {author.email} · Joined {formatDate(author.createdAt)} ·{' '}
                        <strong>{author.bookCount}</strong>{' '}
                        {author.bookCount === 1 ? 'book' : 'books'} (
                        {author.publishedBookCount} published)
                      </p>
                    </div>

                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-action-btn"
                        disabled={busyKey === `role-${author._id}`}
                        onClick={() => handleChangeUserRole(author, 'reader')}
                      >
                        Make Reader
                      </button>
                      <button
                        type="button"
                        className={`admin-action-btn ${
                          author.isActive ? 'warn' : 'ok'
                        }`}
                        disabled={busyKey === `status-${author._id}`}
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
                              disabled={busyKey === `pub-${book._id}`}
                              onClick={() => handleToggleNovelPublication(book)}
                            >
                              {book.publicationStatus === 'Published'
                                ? 'Unpublish'
                                : 'Publish'}
                            </button>

                            <button
                              type="button"
                              className="delete-btn"
                              disabled={busyKey === `del-${book._id}`}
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
                      </td>
                      <td>{formatDate(reader.createdAt)}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-action-btn"
                            disabled={busyKey === `role-${reader._id}`}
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
                            disabled={busyKey === `status-${reader._id}`}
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
                            disabled={busyKey === `pub-${novel._id}`}
                            onClick={() => handleToggleNovelPublication(novel)}
                          >
                            {novel.publicationStatus === 'Published'
                              ? 'Unpublish'
                              : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="delete-btn"
                            disabled={busyKey === `del-${novel._id}`}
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
    </section>
  )
}

export default AdminDashboard
