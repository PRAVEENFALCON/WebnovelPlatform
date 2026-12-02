
import { useEffect, useState } from 'react'
import api from '../services/api'

function AuthorDashboard() {
  const [novels, setNovels] = useState([])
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

  // Load author's novels
  const fetchMyNovels = async () => {
    try {
      setLoading(true)

      const response = await api.get('/novels/author/my-novels')

      const result = response.data
      const data =
        result.novels ||
        result.data ||
        (Array.isArray(result) ? result : [])

      setNovels(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error loading novels:', error)
      setMessage(
        error.response?.data?.message ||
        'Unable to load your novels. Make sure you are logged in as an author.'
      )
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMyNovels()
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
      await fetchMyNovels()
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
      await fetchMyNovels()
    } catch (error) {
      console.error('Error deleting novel:', error)
      setMessage(
        error.response?.data?.message ||
        'Unable to delete novel.'
      )
      setIsError(true)
    }
  }

  return (
    <section className="author-dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="section-label">AUTHOR AREA</p>
          <h1>My Dashboard</h1>
          <p>Manage your novels and publications.</p>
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
            You haven't created any novels yet.
          </p>
        )}

        {!loading && novels.length > 0 && (
          <div className="author-novel-list">
            {novels.map((novel) => (
              <div className="author-novel-card" key={novel._id}>
                <div>
                  <h3>{novel.title}</h3>
                  <p>{novel.description}</p>

                  <div className="details-tags">
                    <span className="genre">
                      {novel.novelStatus}
                    </span>

                    <span className="genre">
                      {novel.publicationStatus}
                    </span>
                  </div>
                </div>

                <div className="author-novel-actions">
                  <button
                    className="edit-btn"
                    onClick={() => handleEdit(novel)}
                  >
                    Edit
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(novel._id)}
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

export default AuthorDashboard
