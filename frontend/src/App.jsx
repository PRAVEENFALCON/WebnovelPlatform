
import { useEffect, useState } from 'react'
import './App.css'
import api from './services/api'
import Auth from './components/Auth'
import NovelDetails from './components/NovelDetails'
import ChapterReader from './components/ChapterReader'
import AuthorDashboard from './components/AuthorDashboard'
import AdminDashboard from './components/AdminDashboard'
import MyLibrary from './components/MyLibrary'

const parseNovels = (result) => {
  const data =
    result?.novels || result?.data || (Array.isArray(result) ? result : [])
  return Array.isArray(data) ? data : []
}

function App() {
  const [novels, setNovels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authRole, setAuthRole] = useState('reader')

  const [selectedNovelId, setSelectedNovelId] = useState(null)
  const [selectedChapterId, setSelectedChapterId] = useState(null)
  const [dashboardView, setDashboardView] = useState(null)

  const fetchNovels = async () => {
    try {
      const response = await api.get('/novels')
      setNovels(parseNovels(response.data))
      setError('')
    } catch (err) {
      console.error('Error fetching novels:', err)
      setError('Unable to load novels. Please make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api
      .get('/novels')
      .then((response) => {
        setNovels(parseNovels(response.data))
        setError('')
      })
      .catch((err) => {
        console.error('Error fetching novels:', err)
        setError('Unable to load novels. Please make sure the backend is running.')
      })
      .finally(() => {
        setLoading(false)
      })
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

  const openAuth = (mode, defaultRole = 'reader') => {
    setAuthMode(mode)
    setAuthRole(defaultRole)
    setAuthOpen(true)
  }

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser)
    setAuthOpen(false)
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      setDashboardView(null)
    }
  }

  const goHome = () => {
    setSelectedNovelId(null)
    setSelectedChapterId(null)
    setDashboardView(null)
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
            }}
          >
            Home
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              goHome()
            }}
          >
            Browse Novels
          </a>

          {user && (
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault()
                setSelectedNovelId(null)
                setSelectedChapterId(null)
                setDashboardView('library')
              }}
            >
              My Library
            </a>
          )}

          {user && ['author', 'admin'].includes(user.role) && (
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault()
                setSelectedNovelId(null)
                setSelectedChapterId(null)
                setDashboardView('author')
              }}
            >
              Author Dashboard
            </a>
          )}

          {user && user.role === 'admin' && (
            <a
              href="#"
              className="admin-nav-link"
              onClick={(e) => {
                e.preventDefault()
                setSelectedNovelId(null)
                setSelectedChapterId(null)
                setDashboardView('admin')
              }}
            >
              Admin Dashboard
            </a>
          )}
        </div>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="welcome-user">
                Hi, {user.username || user.name || 'Reader'}
                {user.role === 'admin' && (
                  <span className="nav-role-badge admin">ADMIN</span>
                )}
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
        {dashboardView === 'admin' && user?.role === 'admin' ? (
          <AdminDashboard onNovelsChange={fetchNovels} />
        ) : dashboardView === 'author' ? (
          <AuthorDashboard onNovelsChange={fetchNovels} />
        ) : dashboardView === 'library' && user ? (
          <MyLibrary
            onBack={goHome}
            onOpenNovel={(id) => {
              setDashboardView(null)
              openNovel(id)
            }}
          />
        ) : selectedChapterId ? (
          <ChapterReader
            chapterId={selectedChapterId}
            onBack={backToNovel}
          />
        ) : selectedNovelId ? (
          <NovelDetails
            novelId={selectedNovelId}
            user={user}
            onRequireLogin={() => openAuth('login')}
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

                  {(!user || ['author', 'admin'].includes(user.role)) && (
                    <button
                      className="secondary-btn"
                      onClick={() => {
                        if (user) {
                          setSelectedNovelId(null)
                          setSelectedChapterId(null)
                          setDashboardView('author')
                        } else {
                          openAuth('register', 'author')
                        }
                      }}
                    >
                      Start Writing
                    </button>
                  )}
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
          initialRole={authRole}
        />
      )}
    </div>
  )
}

export default App
