import { useState } from 'react'
import api from '../services/api'

const isValidEmail = (email) => {
  const trimmed = email.trim()
  if (!trimmed || trimmed.length > 254) return false

  const parts = trimmed.split('@')
  if (parts.length !== 2) return false

  const [local, domain] = parts
  if (!local || local.length > 64 || !domain || domain.length > 253) {
    return false
  }
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false
  }
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) {
    return false
  }
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return false
  }

  const labels = domain.split('.')
  if (labels.length < 2) return false
  if (!/^[A-Za-z]{2,}$/.test(labels[labels.length - 1])) return false

  return labels.every(
    (label) =>
      label.length > 0 &&
      label.length <= 63 &&
      /^[A-Za-z0-9-]+$/.test(label) &&
      !label.startsWith('-') &&
      !label.endsWith('-')
  )
}

const getPasswordRules = (password, username, email) => {
  const lowerPassword = password.toLowerCase()
  const cleanUsername = username.trim().toLowerCase()
  const cleanEmail = email.trim().toLowerCase()
  const emailLocal = cleanEmail.split('@')[0] || ''

  const notPersonal =
    password.length > 0 &&
    lowerPassword !== cleanUsername &&
    lowerPassword !== cleanEmail &&
    !(cleanUsername.length >= 3 && lowerPassword.includes(cleanUsername)) &&
    !(emailLocal.length >= 3 && lowerPassword.includes(emailLocal))

  return [
    {
      label: '8–64 characters',
      ok: password.length >= 8 && password.length <= 64,
      error:
        password.length > 64
          ? 'Password cannot exceed 64 characters'
          : 'Password must be at least 8 characters long'
    },
    {
      label: '1 uppercase letter (A-Z)',
      ok: /[A-Z]/.test(password),
      error: 'Password must include at least 1 uppercase letter (A-Z)'
    },
    {
      label: '1 lowercase letter (a-z)',
      ok: /[a-z]/.test(password),
      error: 'Password must include at least 1 lowercase letter (a-z)'
    },
    {
      label: '1 number (0-9)',
      ok: /[0-9]/.test(password),
      error: 'Password must include at least 1 number (0-9)'
    },
    {
      label: '1 special character (e.g., !@#$%^&*)',
      ok: /[^A-Za-z0-9\s]/.test(password),
      error: 'Password must include at least 1 special character (e.g., !@#$%^&*)'
    },
    {
      label: 'No leading or trailing spaces',
      ok: password.length > 0 && password === password.trim(),
      error: 'Password cannot have leading or trailing spaces'
    },
    {
      label: 'Does not match or contain username/email',
      ok: notPersonal,
      error: 'Password cannot match or contain your username or email'
    }
  ]
}

function Auth({
  onLogin,
  onClose,
  initialMode = 'login',
  initialRole = 'reader'
}) {
  const [isRegister, setIsRegister] = useState(initialMode === 'register')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(initialRole)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const passwordRules = getPasswordRules(password, username, email)

  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setIsError(false)

    if (!isValidEmail(email)) {
      setIsError(true)
      setMessage('Please provide a valid email address')
      return
    }

    if (isRegister) {
      if (username.trim().length < 3 || username.trim().length > 30) {
        setIsError(true)
        setMessage('Username must be between 3 and 30 characters')
        return
      }

      const failedRule = passwordRules.find((rule) => !rule.ok)
      if (failedRule) {
        setIsError(true)
        setMessage(failedRule.error)
        return
      }
    }

    setLoading(true)

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login'

      const data = isRegister
        ? { username: username.trim(), email: email.trim(), password, role }
        : { email: email.trim(), password }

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
                <div
                  className="role-selector"
                  role="radiogroup"
                  aria-label="Account role"
                >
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
              placeholder="name@example.com"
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
              maxLength={64}
              required
            />

            {isRegister && (
              <ul className="password-rules" aria-label="Password requirements">
                {passwordRules.map((rule) => (
                  <li
                    key={rule.label}
                    className={password.length === 0 ? '' : rule.ok ? 'met' : 'unmet'}
                  >
                    {password.length === 0 ? '•' : rule.ok ? '✓' : '✕'} {rule.label}
                  </li>
                ))}
              </ul>
            )}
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
