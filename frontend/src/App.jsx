
import './App.css'

function App() {
  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">📚</span>
          NovelVerse
        </div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="#">Browse Novels</a>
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

        <section className="featured-section">
          <div className="section-heading">
            <div>
              <p className="section-label">EXPLORE</p>
              <h2>Featured Novels</h2>
            </div>

            <a href="#" className="view-all">
              View All →
            </a>
          </div>

          <div className="novel-grid">
            <div className="novel-card">
              <div className="novel-cover cover-one">
                <span>FANTASY</span>
                <h3>The Lost Kingdom</h3>
              </div>

              <div className="novel-info">
                <h3>The Lost Kingdom</h3>
                <p>by Alex Morgan</p>
                <span className="genre">Fantasy</span>
              </div>
            </div>

            <div className="novel-card">
              <div className="novel-cover cover-two">
                <span>ROMANCE</span>
                <h3>Midnight Love</h3>
              </div>

              <div className="novel-info">
                <h3>Midnight Love</h3>
                <p>by Sarah Williams</p>
                <span className="genre">Romance</span>
              </div>
            </div>

            <div className="novel-card">
              <div className="novel-cover cover-three">
                <span>MYSTERY</span>
                <h3>The Silent Secret</h3>
              </div>

              <div className="novel-info">
                <h3>The Silent Secret</h3>
                <p>by James Carter</p>
                <span className="genre">Mystery</span>
              </div>
            </div>

            <div className="novel-card">
              <div className="novel-cover cover-four">
                <span>SCI-FI</span>
                <h3>Beyond the Stars</h3>
              </div>

              <div className="novel-info">
                <h3>Beyond the Stars</h3>
                <p>by Emily Rose</p>
                <span className="genre">Sci-Fi</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
