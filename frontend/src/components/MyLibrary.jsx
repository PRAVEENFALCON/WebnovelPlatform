import { useEffect, useState } from 'react'
import api from '../services/api'

function MyLibrary({ onOpenNovel, onBack }) {
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    api
      .get('/bookmarks')
      .then((response) => {
        setBookmarks(response.data.bookmarks || [])
        setIsError(false)
      })
      .catch((error) => {
        console.error('Error fetching bookmarks:', error)
        setMessage(
          error.response?.data?.message || 'Unable to load your library.'
        )
        setIsError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const handleRemoveBookmark = async (novelId, title) => {
    try {
      await api.delete(`/bookmarks/${novelId}`)
      setBookmarks((prev) =>
        prev.filter((item) => (item.novel?._id || item.novel) !== novelId)
      )
      setMessage(`Removed "${title}" from My Library.`)
      setIsError(false)
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Unable to remove bookmark.'
      )
      setIsError(true)
    }
  }

  return (
    <section className="author-dashboard">
      <button className="back-btn" onClick={onBack}>
        ← Back to Home
      </button>

      <div className="dashboard-heading">
        <div>
          <p className="section-label">MY LIBRARY</p>
          <h1>Bookmarked Novels ({bookmarks.length})</h1>
          <p>Quickly jump back into the stories you saved.</p>
        </div>
      </div>

      {message && (
        <p className={isError ? 'error-message' : 'success-message'}>
          {message}
        </p>
      )}

      {loading && <p className="loading-message">Loading your bookmarks...</p>}

      {!loading && bookmarks.length === 0 && (
        <p className="empty-message">
          You haven&apos;t bookmarked any novels yet. Open any published novel
          and click &ldquo;+ Bookmark Novel&rdquo;.
        </p>
      )}

      {!loading && bookmarks.length > 0 && (
        <div className="author-novel-list">
          {bookmarks.map((item) => {
            const novel = item.novel
            if (!novel) return null
            const authorName = novel.author?.username || 'Unknown Author'

            return (
              <div className="author-novel-card" key={item._id}>
                <div>
                  <h3>{novel.title}</h3>
                  <p>
                    by {authorName} · {novel.novelStatus || 'Ongoing'}
                  </p>

                  <div className="details-tags">
                    {novel.genres?.map((genre) => (
                      <span className="genre" key={genre}>
                        {genre}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="author-novel-actions">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => onOpenNovel(novel._id)}
                  >
                    Read Novel
                  </button>

                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => handleRemoveBookmark(novel._id, novel.title)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default MyLibrary
