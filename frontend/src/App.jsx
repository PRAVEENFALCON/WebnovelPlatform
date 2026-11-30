
import { useEffect, useState } from 'react'
import './App.css'
import api from './services/api'

function App() {
  const [novels, setNovels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchNovels = async () => {
      try {
        const response = await api.get('/novels')

        // Handle common API response formats
        const result = response.data

        const novelsData =
          result.novels ||
          result.data ||
          (Array.isArray(result) ? result : [])

        setNovels(Array.isArray(novelsData) ? novelsData : [])
      } catch (error) {
        console.error('Error fetching novels:', error)
        setError('Unable to load novels. Please make sure the backend server is running.')
      } finally {
        setLoading(false)
      }
    }

    fetchNovels()
  }, [])

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">📚</span>
          NovelVerse
        </div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="#featured">Browse Novels</a>
          <a href="#">My Library</a>
        </div>

        <div className="nav-actions">
          <button className="login-btn">Login</button>
          <button className="signup-btn">Sign Up</button>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="hero-label">YOUR NEXT GREAT READ</p>

            <h1>
              Discover stories
              <br />
              <span>that stay with you.</span>
            </h1>

            <p className="hero-description">
              Explore amazing novels, discover new authors, and
              immerse yourself in worlds beyond imagination.
            </p>

            <div className="hero-buttons">
              <button className="primary-btn">Explore Novels</button>
              <button className="secondary-btn">Start Writing</button>
            </div>
          </div>
        </section>

        <section className="featured-section" id="featured">
          <div className="section-heading">
            <div>
              <p className="section-label">EXPLORE</p>
              <h2>Featured Novels</h2>
            </div>

            <a href="#featured" className="view-all">
              View All →
            </a>
          </div>

          {loading && <p className="loading-message">Loading novels...</p>}

          {error && <p className="error-message">{error}</p>}

          {!loading && !error && novels.length === 0 && (
            <p className="empty-message">
              No published novels found yet.
            </p>
          )}

          {!loading && !error && novels.length > 0 && (
            <div className="novel-grid">
              {novels.map((novel, index) => {
                const coverClasses = [
                  'cover-one',
                  'cover-two',
                  'cover-three',
                  'cover-four',
                ]

                const authorName =
                  novel.author?.username ||
                  novel.author?.name ||
                  'Unknown Author'

                return (
                  <div className="novel-card" key={novel._id}>
                    <div
                      className={`novel-cover ${coverClasses[index % coverClasses.length]}`}
                    >
                      <span>
                        {novel.genres?.[0] || 'NOVEL'}
                      </span>

                      <h3>{novel.title}</h3>
                    </div>

                    <div className="novel-info">
                      <h3>{novel.title}</h3>
                      <p>by {authorName}</p>

                      <span className="genre">
                        {novel.genres?.[0] || 'General'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
