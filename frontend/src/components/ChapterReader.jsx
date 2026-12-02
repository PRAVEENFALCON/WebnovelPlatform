
import { useEffect, useState } from 'react'
import api from '../services/api'

function ChapterReader({ chapterId, onBack }) {
  const [chapter, setChapter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchChapter = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get(`/chapters/${chapterId}`)

        const chapterData =
          response.data.chapter ||
          response.data.data ||
          response.data

        setChapter(chapterData)
      } catch (error) {
        console.error('Error fetching chapter:', error)

        setError(
          error.response?.data?.message ||
          'Unable to load this chapter.'
        )
      } finally {
        setLoading(false)
      }
    }

    if (chapterId) {
      fetchChapter()
    }
  }, [chapterId])

  if (loading) {
    return <div className="reader-message">Loading chapter...</div>
  }

  if (error || !chapter) {
    return (
      <div className="reader-message">
        <p>{error || 'Chapter not found.'}</p>
        <button className="secondary-btn" onClick={onBack}>
          Go Back
        </button>
      </div>
    )
  }

  return (
    <section className="chapter-reader">
      <button className="back-btn" onClick={onBack}>
        ← Back to Chapters
      </button>

      <div className="reader-content">
        <p className="reader-novel-title">
          {chapter.novel?.title || 'NovelVerse'}
        </p>

        <p className="reader-chapter-number">
          Chapter {chapter.chapterNumber}
        </p>

        <h1>{chapter.title}</h1>

        <div className="reader-divider"></div>

        <article className="chapter-content">
          {chapter.content}
        </article>

        <div className="reader-footer">
          <button className="secondary-btn" onClick={onBack}>
            Back to Chapters
          </button>
        </div>
      </div>
    </section>
  )
}

export default ChapterReader
