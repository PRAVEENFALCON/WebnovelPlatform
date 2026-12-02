
import { useEffect, useState } from 'react'
import './App.css'
import api from './services/api'
import Auth from './components/Auth'
import NovelDetails from './components/NovelDetails'
import ChapterReader from './components/ChapterReader'
import AuthorDashboard from './components/AuthorDashboard'

function App() {
  const [novels, setNovels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')

  const [selectedNovelId, setSelectedNovelId] = useState(null)
  const [selectedChapterId, setSelectedChapterId] = useState(null)
  const [showDashboard, setShowDashboard] = useState(false)

  useEffect(() => {
    const fetchNovels = async () => {
      try {
        const response = await api.get('/novels')
        const result = response.data

        const novelsData =
          result.novels ||
          result.data ||
          (Array.isArray(result) ? result : [])

        setNovels(Array.isArray(novelsData) ? novelsData : [])
      } catch (error) {
        console.error('Error fetching novels:', error)
        setError('Unable to load novels. Please make sure the backend is running.')
      } finally {
        setLoading(false)
      }
    }

    fetchNovels()
  }, [])

  useEffect(() => {
    const checkLogin = async () => {
      try {
        const response = await api.get('/auth/me')
        setUser(response.data.user || response.data)
      } catch {
        setUser(null)
      }
    }

    checkLogin()
  }, [])

  const openAuth = (mode) => {
    setAuthMode(mode)
    setAuthOpen(true)
  }

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser)
    setAuthOpen(false)
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
    } catch (error) {
      console.error('Logout error:', error)
      setUser(null)
      setShowDashboard(false)
    }
  }

  const goHome = () => {
    setSelectedNovelId(null)
    setSelectedChapterId(null)
    setShowDashboard(false)
  }

  const openNovel = (novelId) => {
    setSelectedNovelId(novelId)
    setSelectedChapterId(null)
  }

  const openChapter = (chapterId) => {
    setSelectedChapterId(chapterId)
  }

  const backToNovel = () => {
    setSelectedChapterId(null)
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo" onClick={goHome} style={{ cursor: 'pointer' }}>
          <span className="logo-icon">📚</span>
          NovelVerse
        </div>

        <div className="nav-links">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              goHome()
              setShowDashboard(false)
            }}
          >
            Home
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              goHome()
              setShowDashboard(false)
            }}
          >
            Browse Novels
          </a>

          {user && ['author', 'admin'].includes(user.role) && (
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault()
                setSelectedNovelId(null)
                setSelectedChapterId(null)
                setShowDashboard(true)
              }}
            >
              Author Dashboard
            </a>
          )}
        </div>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="welcome-user">
                Hi, {user.username || user.name || 'Reader'}
              </span>

              <button className="login-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button className="login-btn" onClick={() => openAuth('login')}>
                Login
              </button>

              <button className="signup-btn" onClick={() => openAuth('register')}>
                Sign Up
              </button>
            </>
          )}
        </div>
      </nav>

      <main>
        {showDashboard ? (
          <AuthorDashboard />
        ) : selectedChapterId ? (
          <ChapterReader
            chapterId={selectedChapterId}
            onBack={backToNovel}
          />
        ) : selectedNovelId ? (
          <NovelDetails
            novelId={selectedNovelId}
            onBack={goHome}
            onReadChapter={openChapter}
          />
        ) : (
          <>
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
                  <button
                    className="primary-btn"
                    onClick={() => document.getElementById('featured')?.scrollIntoView({
                      behavior: 'smooth',
                    })}
                  >
                    Explore Novels
                  </button>

                  <button
                    className="secondary-btn"
                    onClick={() => openAuth('register')}
                  >
                    Start Writing
                  </button>
                </div>
              </div>
            </section>

            <section className="featured-section" id="featured">
              <div className="section-heading">
                <div>
                  <p className="section-label">EXPLORE</p>
                  <h2>Featured Novels</h2>
                </div>
              </div>

              {loading && <p className="loading-message">Loading novels...</p>}

              {error && <p className="error-message">{error}</p>}

              {!loading && !error && novels.length === 0 && (
                <p className="empty-message">No published novels found yet.</p>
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
                      <div
                        className="novel-card"
                        key={novel._id}
                        onClick={() => openNovel(novel._id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            openNovel(novel._id)
                          }
                        }}
                      >
                        <div
                          className={`novel-cover ${coverClasses[index % coverClasses.length]}`}
                        >
                          <span>{novel.genres?.[0] || 'NOVEL'}</span>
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
          </>
        )}
      </main>

      {authOpen && (
        <Auth
          onLogin={handleLogin}
          onClose={() => setAuthOpen(false)}
          initialMode={authMode}
        />
      )}
    </div>
  )
}

export default App
