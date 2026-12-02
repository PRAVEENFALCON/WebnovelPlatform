import { useCallback, useEffect, useState } from 'react'
import api from '../services/api'

function AuthorDashboard({ onNovelsChange }) {
  const [novels, setNovels] = useState([])
  const [chapters, setChapters] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    genres: '',
    novelStatus: 'Ongoing',
    publicationStatus: 'Draft'
  })

  // Chapter management state
  const [managingNovel, setManagingNovel] = useState(null)
  const [showChapterForm, setShowChapterForm] = useState(false)
  const [editingChapterId, setEditingChapterId] = useState(null)
  const [chapterForm, setChapterForm] = useState({
    chapterNumber: 1,
    title: '',
    content: '',
    publicationStatus: 'Draft'
  })

  const fetchDashboardData = useCallback(async () => {
    try {
      const [novelsRes, chaptersRes] = await Promise.all([
        api.get('/novels/author/my-novels'),
        api.get('/chapters/author/my-chapters')
      ])

      const novelsResult = novelsRes.data
      const novelsData =
        novelsResult.novels ||
        novelsResult.data ||
        (Array.isArray(novelsResult) ? novelsResult : [])

      const chaptersResult = chaptersRes.data
      const chaptersData =
        chaptersResult.chapters ||
        chaptersResult.data ||
        (Array.isArray(chaptersResult) ? chaptersResult : [])

      setNovels(Array.isArray(novelsData) ? novelsData : [])
      setChapters(Array.isArray(chaptersData) ? chaptersData : [])
    } catch (error) {
      console.error('Error loading author data:', error)
      setMessage(
        error.response?.data?.message ||
          'Unable to load your novels. Make sure you are logged in as an author.'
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
        const [novelsRes, chaptersRes] = await Promise.all([
          api.get('/novels/author/my-novels'),
          api.get('/chapters/author/my-chapters')
        ])
        if (!active) return

        const novelsResult = novelsRes.data
        const novelsData =
          novelsResult.novels ||
          novelsResult.data ||
          (Array.isArray(novelsResult) ? novelsResult : [])

        const chaptersResult = chaptersRes.data
        const chaptersData =
          chaptersResult.chapters ||
          chaptersResult.data ||
          (Array.isArray(chaptersResult) ? chaptersResult : [])

        setNovels(Array.isArray(novelsData) ? novelsData : [])
        setChapters(Array.isArray(chaptersData) ? chaptersData : [])
      } catch (error) {
        if (!active) return
        console.error('Error loading author data:', error)
        setMessage(
          error.response?.data?.message ||
            'Unable to load your novels. Make sure you are logged in as an author.'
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

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      genres: '',
      novelStatus: 'Ongoing',
      publicationStatus: 'Draft'
    })

    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const novelData = {
        ...formData,
        genres: formData.genres
          .split(',')
          .map((genre) => genre.trim())
          .filter(Boolean)
      }

      if (editingId) {
        await api.put(`/novels/${editingId}`, novelData)
        setMessage('Novel updated successfully!')
      } else {
        await api.post('/novels', novelData)
        setMessage('Novel created successfully!')
      }

      setIsError(false)
      resetForm()
      await fetchDashboardData()
      onNovelsChange?.()
    } catch (error) {
      console.error('Error saving novel:', error)
      setMessage(
        error.response?.data?.message ||
          'Unable to save novel. Please check the information.'
      )
      setIsError(true)
    }
  }

  const handleEdit = (novel) => {
    setFormData({
      title: novel.title || '',
      description: novel.description || '',
      genres: novel.genres?.join(', ') || '',
      novelStatus: novel.novelStatus || 'Ongoing',
      publicationStatus: novel.publicationStatus || 'Draft'
    })

    setEditingId(novel._id)
    setShowForm(true)
    setMessage('')
  }

  const handleDelete = async (novelId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this novel?'
    )

    if (!confirmed) return

    try {
      await api.delete(`/novels/${novelId}`)
      setMessage('Novel deleted successfully!')
      setIsError(false)
      await fetchDashboardData()
      onNovelsChange?.()
    } catch (error) {
      console.error('Error deleting novel:', error)
      setMessage(
        error.response?.data?.message ||
          'Unable to delete novel.'
      )
      setIsError(true)
    }
  }

  // Helpers for chapters of the currently selected novel
  const getNovelChapters = (novelId) =>
    chapters
      .filter((ch) => (ch.novel?._id || ch.novel) === novelId)
      .sort((a, b) => a.chapterNumber - b.chapterNumber)

  const getNextChapterNumber = (novelId) => {
    const existing = getNovelChapters(novelId)
    if (existing.length === 0) return 1
    return Math.max(...existing.map((ch) => ch.chapterNumber)) + 1
  }

  const openChapterManager = (novel) => {
    setManagingNovel(novel)
    setShowForm(false)
    setShowChapterForm(false)
    setEditingChapterId(null)
    setMessage('')
    setIsError(false)
  }

  const closeChapterManager = () => {
    setManagingNovel(null)
    setShowChapterForm(false)
    setEditingChapterId(null)
    setMessage('')
  }

  const resetChapterForm = (novelId = managingNovel?._id) => {
    setChapterForm({
      chapterNumber: novelId ? getNextChapterNumber(novelId) : 1,
      title: '',
      content: '',
      publicationStatus: 'Draft'
    })
    setEditingChapterId(null)
    setShowChapterForm(false)
  }

  const handleChapterChange = (e) => {
    setChapterForm({
      ...chapterForm,
      [e.target.name]: e.target.value
    })
  }

  const handleChapterSubmit = async (e) => {
    e.preventDefault()
    if (!managingNovel) return

    try {
      const payload = {
        chapterNumber: Number(chapterForm.chapterNumber),
        title: chapterForm.title,
        content: chapterForm.content,
        publicationStatus: chapterForm.publicationStatus
      }

      if (editingChapterId) {
        await api.put(`/chapters/${editingChapterId}`, payload)
        setMessage('Chapter updated successfully!')
      } else {
        await api.post(`/chapters/novel/${managingNovel._id}`, payload)
        setMessage('Chapter created successfully!')
      }

      setIsError(false)
      setShowChapterForm(false)
      setEditingChapterId(null)
      await fetchDashboardData()
    } catch (error) {
      console.error('Error saving chapter:', error)
      setMessage(
        error.response?.data?.message ||
          'Unable to save chapter. Please check the fields.'
      )
      setIsError(true)
    }
  }

  const handleEditChapter = (chapter) => {
    setChapterForm({
      chapterNumber: chapter.chapterNumber,
      title: chapter.title || '',
      content: chapter.content || '',
      publicationStatus: chapter.publicationStatus || 'Draft'
    })
    setEditingChapterId(chapter._id)
    setShowChapterForm(true)
    setMessage('')
  }

  const handleToggleChapterPublish = async (chapter) => {
    const nextStatus =
      chapter.publicationStatus === 'Published' ? 'Draft' : 'Published'

    try {
      await api.put(`/chapters/${chapter._id}`, {
        publicationStatus: nextStatus
      })
      setMessage(`Chapter marked as ${nextStatus}!`)
      setIsError(false)
      await fetchDashboardData()
    } catch (error) {
      console.error('Error toggling chapter status:', error)
      setMessage(
        error.response?.data?.message || 'Unable to update chapter status.'
      )
      setIsError(true)
    }
  }

  const handleDeleteChapter = async (chapterId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this chapter?'
    )
    if (!confirmed) return

    try {
      await api.delete(`/chapters/${chapterId}`)
      setMessage('Chapter deleted successfully!')
      setIsError(false)
      await fetchDashboardData()
    } catch (error) {
      console.error('Error deleting chapter:', error)
      setMessage(
        error.response?.data?.message || 'Unable to delete chapter.'
      )
      setIsError(true)
    }
  }

  if (managingNovel) {
    const activeNovel =
      novels.find((n) => n._id === managingNovel._id) || managingNovel
    const novelChapters = getNovelChapters(activeNovel._id)

    return (
      <section className="author-dashboard">
        <button className="back-btn" onClick={closeChapterManager}>
          ← Back to My Novels
        </button>

        <div className="dashboard-heading">
          <div>
            <p className="section-label">CHAPTER MANAGER</p>
            <h1>{activeNovel.title}</h1>
            <p>
              Novel visibility: <strong>{activeNovel.publicationStatus}</strong>
              {activeNovel.publicationStatus !== 'Published' &&
                ' (Publish the novel so readers can view its published chapters.)'}
            </p>
          </div>

          <button
            className="primary-btn"
            onClick={() => {
              setChapterForm({
                chapterNumber: getNextChapterNumber(activeNovel._id),
                title: '',
                content: '',
                publicationStatus: 'Draft'
              })
              setEditingChapterId(null)
              setShowChapterForm(true)
              setMessage('')
            }}
          >
            + Add Chapter
          </button>
        </div>

        {message && (
          <p className={isError ? 'error-message' : 'success-message'}>
            {message}
          </p>
        )}

        {showChapterForm && (
          <div className="novel-form-card">
            <h2>{editingChapterId ? 'Edit Chapter' : 'Add New Chapter'}</h2>

            <form onSubmit={handleChapterSubmit}>
              <div className="chapter-form-row">
                <div className="form-group">
                  <label>Chapter Number</label>
                  <input
                    type="number"
                    name="chapterNumber"
                    min={1}
                    value={chapterForm.chapterNumber}
                    onChange={handleChapterChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Publication Status</label>
                  <select
                    name="publicationStatus"
                    value={chapterForm.publicationStatus}
                    onChange={handleChapterChange}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Chapter Title</label>
                <input
                  type="text"
                  name="title"
                  value={chapterForm.title}
                  onChange={handleChapterChange}
                  placeholder="Enter chapter title"
                  maxLength={200}
                  required
                />
              </div>

              <div className="form-group">
                <label>Chapter Content</label>
                <textarea
                  name="content"
                  value={chapterForm.content}
                  onChange={handleChapterChange}
                  placeholder="Write your chapter content here..."
                  rows={12}
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="primary-btn">
                  {editingChapterId ? 'Update Chapter' : 'Create Chapter'}
                </button>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => resetChapterForm(activeNovel._id)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="my-novels-section">
          <h2>Chapters ({novelChapters.length})</h2>

          {novelChapters.length === 0 ? (
            <p className="empty-message">
              No chapters added to this book yet. Click &ldquo;+ Add Chapter&rdquo; to
              write Chapter 1.
            </p>
          ) : (
            <div className="author-novel-list">
              {novelChapters.map((chapter) => (
                <div className="author-novel-card" key={chapter._id}>
                  <div>
                    <h3>
                      Chapter {chapter.chapterNumber}: {chapter.title}
                    </h3>
                    <p className="chapter-preview">
                      {chapter.content?.length > 160
                        ? `${chapter.content.slice(0, 160)}...`
                        : chapter.content}
                    </p>

                    <div className="details-tags">
                      <span className="genre">{chapter.publicationStatus}</span>
                    </div>
                  </div>

                  <div className="author-novel-actions">
                    <button
                      type="button"
                      className="chapters-btn"
                      onClick={() => handleToggleChapterPublish(chapter)}
                    >
                      {chapter.publicationStatus === 'Published'
                        ? 'Move to Draft'
                        : 'Publish'}
                    </button>

                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEditChapter(chapter)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDeleteChapter(chapter._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="author-dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="section-label">AUTHOR AREA</p>
          <h1>My Dashboard</h1>
          <p>Manage your novels, chapters, and publications.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            resetForm()
            setShowForm(true)
            setMessage('')
          }}
        >
          + Create Novel
        </button>
      </div>

      {message && (
        <p className={isError ? 'error-message' : 'success-message'}>
          {message}
        </p>
      )}

      {showForm && (
        <div className="novel-form-card">
          <h2>{editingId ? 'Edit Novel' : 'Create New Novel'}</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Novel Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter novel title"
                maxLength={150}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Write a description"
                maxLength={5000}
                rows={5}
                required
              />
            </div>

            <div className="form-group">
              <label>Genres (separate with commas)</label>
              <input
                type="text"
                name="genres"
                value={formData.genres}
                onChange={handleChange}
                placeholder="Fantasy, Adventure, Romance"
              />
            </div>

            <div className="form-group">
              <label>Novel Status</label>
              <select
                name="novelStatus"
                value={formData.novelStatus}
                onChange={handleChange}
              >
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Hiatus">Hiatus</option>
              </select>
            </div>

            <div className="form-group">
              <label>Publication Status</label>
              <select
                name="publicationStatus"
                value={formData.publicationStatus}
                onChange={handleChange}
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </div>

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                {editingId ? 'Update Novel' : 'Create Novel'}
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="my-novels-section">
        <h2>My Novels ({novels.length})</h2>

        {loading && <p>Loading your novels...</p>}

        {!loading && novels.length === 0 && (
          <p className="empty-message">
            You haven&apos;t created any novels yet.
          </p>
        )}

        {!loading && novels.length > 0 && (
          <div className="author-novel-list">
            {novels.map((novel) => {
              const novelChapterCount = getNovelChapters(novel._id).length

              return (
                <div className="author-novel-card" key={novel._id}>
                  <div>
                    <h3>{novel.title}</h3>
                    <p>{novel.description}</p>

                    <div className="details-tags">
                      <span className="genre">{novel.novelStatus}</span>

                      <span className="genre">{novel.publicationStatus}</span>

                      <span className="genre">
                        {novelChapterCount}{' '}
                        {novelChapterCount === 1 ? 'Chapter' : 'Chapters'}
                      </span>
                    </div>
                  </div>

                  <div className="author-novel-actions">
                    <button
                      type="button"
                      className="chapters-btn"
                      onClick={() => openChapterManager(novel)}
                    >
                      Chapters
                    </button>

                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEdit(novel)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => handleDelete(novel._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

export default AuthorDashboard
