
import { useEffect, useState } from 'react'
import api from '../services/api'

function NovelDetails({ novelId, onBack, onReadChapter }) {
  const [novel, setNovel] = useState(null)
  const [chapters, setChapters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchNovelDetails = async () => {
      try {
        setLoading(true)
        setError('')

        const [novelResponse, chapterResponse] = await Promise.all([
          api.get(`/novels/${novelId}`),
          api.get(`/chapters/novel/${novelId}`)
        ])

        const novelData =
          novelResponse.data.novel || novelResponse.data.data || novelResponse.data

        const chapterData =
          chapterResponse.data.chapters ||
          chapterResponse.data.data ||
          (Array.isArray(chapterResponse.data)
            ? chapterResponse.data
            : [])

        setNovel(novelData)
        setChapters(Array.isArray(chapterData) ? chapterData : [])
      } catch (error) {
        console.error('Error fetching novel details:', error)
        setError(
          error.response?.data?.message ||
          'Unable to load novel details. Please try again.'
        )
      } finally {
        setLoading(false)
      }
    }

    if (novelId) {
      fetchNovelDetails()
    }
  }, [novelId])

  if (loading) {
    return <div className="details-message">Loading novel details...</div>
  }

  if (error || !novel) {
    return (
      <div className="details-message">
        <p>{error || 'Novel not found.'}</p>
        <button className="secondary-btn" onClick={onBack}>
          Go Back
        </button>
      </div>
    )
  }

  const authorName =
    novel.author?.username ||
    novel.author?.name ||
    'Unknown Author'

  return (
    <section className="novel-details">
      <button className="back-btn" onClick={onBack}>
        ← Back to Home
      </button>

      <div className="details-content">
        <div className="details-cover">
          <h2>{novel.title}</h2>
          <span>{novel.genres?.[0] || 'NOVEL'}</span>
        </div>

        <div className="details-info">
          <p className="section-label">NOVEL DETAILS</p>

          <h1>{novel.title}</h1>

          <p className="details-author">
            Written by {authorName}
          </p>

          <div className="details-tags">
            {novel.genres?.map((genre) => (
              <span className="genre" key={genre}>
                {genre}
              </span>
            ))}

            <span className="genre">
              {novel.novelStatus || 'Ongoing'}
            </span>
          </div>

          <h3>About This Novel</h3>

          <p className="details-description">
            {novel.description || 'No description available.'}
          </p>

          <h3 className="chapter-heading">
            Chapters ({chapters.length})
          </h3>

          {chapters.length === 0 ? (
            <p className="empty-message">
              No published chapters available yet.
            </p>
          ) : (
            <div className="chapter-list">
              {chapters.map((chapter) => (
                <button
                  className="chapter-item"
                  key={chapter._id}
                  onClick={() => onReadChapter(chapter._id)}
                >
                  <span>
                    Chapter {chapter.chapterNumber}: {chapter.title}
                  </span>

                  <span className="chapter-arrow">→</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default NovelDetails
