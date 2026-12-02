
import { useState } from 'react'
import api from '../services/api'

function Auth({ onLogin, onClose, initialMode = 'login', initialRole = 'reader' }) {
  const [isRegister, setIsRegister] = useState(initialMode === 'register')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(initialRole)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')
    setIsError(false)

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login'

      const data = isRegister
        ? { username, email, password, role }
        : { email, password }

      const response = await api.post(endpoint, data)

      setMessage(response.data.message || 'Success!')

      if (!isRegister && onLogin) {
        onLogin(response.data.user)
      }

      if (isRegister) {
        setIsRegister(false)
        setUsername('')
        setPassword('')
        setRole('reader')
      }
    } catch (error) {
      setIsError(true)

      setMessage(
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <button className="auth-close" onClick={onClose}>
          ✕
        </button>

        <div className="auth-logo">📚 NovelVerse</div>

        <h2>{isRegister ? 'Create Account' : 'Welcome Back'}</h2>

        <p className="auth-subtitle">
          {isRegister
            ? 'Create an account to discover and bookmark novels.'
            : 'Login to continue your reading journey.'}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  minLength={3}
                  maxLength={30}
                  required
                />
              </div>

              <div className="form-group">
                <label>Sign up as</label>
                <div className="role-selector" role="radiogroup" aria-label="Account role">
                  <button
                    type="button"
                    className={`role-option ${role === 'reader' ? 'active' : ''}`}
                    onClick={() => setRole('reader')}
                    aria-pressed={role === 'reader'}
                  >
                    <strong>Reader</strong>
                    <span>Read &amp; bookmark novels</span>
                  </button>

                  <button
                    type="button"
                    className={`role-option ${role === 'author' ? 'active' : ''}`}
                    onClick={() => setRole('author')}
                    aria-pressed={role === 'author'}
                  >
                    <strong>Author</strong>
                    <span>Write &amp; publish novels</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              minLength={8}
              required
            />
          </div>

          {message && (
            <div className={`auth-message ${isError ? 'error' : 'success'}`}>
              {message}
            </div>
          )}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegister
                ? 'Create Account'
                : 'Login'}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}

          <button
            onClick={() => {
              setIsRegister(!isRegister)
              setMessage('')
            }}
          >
            {isRegister ? 'Login' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Auth
