import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Info } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import AuthField from '../components/AuthField.jsx'
import AuthLayout from '../components/AuthLayout.jsx'
import { isValidEmail } from '../utils/authValidation.js'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    const nextErrors = {}
    if (!email.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setMessage(
      'Authentication is not connected yet. You have not been signed in, and your credentials were not sent or saved.',
    )
  }

  function handleEmailChange(event) {
    setEmail(event.target.value)
    setErrors((current) => ({ ...current, email: '' }))
    setMessage('')
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value)
    setErrors((current) => ({ ...current, password: '' }))
    setMessage('')
  }

  return (
    <AuthLayout pageName="Sign in">
      <div className="mb-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">READORA ACCOUNT</p>
        <h2 className="mt-3 text-3xl font-medium tracking-[-0.06em] text-white">Welcome back</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Continue your journey with Readora.
        </p>
      </div>

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <AuthField
          autoComplete="email"
          error={errors.email}
          id="login-email"
          label="Email address"
          name="email"
          onChange={handleEmailChange}
          placeholder="you@example.com"
          type="email"
          value={email}
        />

        <AuthField
          autoComplete="current-password"
          error={errors.password}
          id="login-password"
          label="Password"
          name="password"
          onChange={handlePasswordChange}
          placeholder="Enter your password"
          trailing={
            <button
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="grid size-9 place-items-center rounded-lg text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-400"
              onClick={() => setShowPassword((visible) => !visible)}
              type="button"
            >
              {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          }
          type={showPassword ? 'text' : 'password'}
          value={password}
        />

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-zinc-400">
            <input
              checked={rememberMe}
              className="size-4 accent-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
              onChange={(event) => setRememberMe(event.target.checked)}
              type="checkbox"
            />
            Remember me
          </label>
          <button
            className="rounded-sm text-xs font-medium text-violet-300 transition-colors hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400"
            onClick={() => {
              setMessage('Password recovery will be available when authentication is connected.')
            }}
            type="button"
          >
            Forgot password?
          </button>
        </div>

        {message && (
          <p className="flex items-start gap-2.5 rounded-xl border border-blue-300/15 bg-blue-300/[0.06] px-3.5 py-3 text-xs leading-5 text-blue-100/90" role="status">
            <Info className="mt-0.5 shrink-0 text-blue-300" size={15} aria-hidden="true" />
            <span>{message}</span>
          </p>
        )}

        <motion.button
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(106,78,226,0.24)] transition-shadow hover:shadow-[0_10px_34px_rgba(106,78,226,0.36)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
          type="submit"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.99 }}
        >
          Sign In
          <ArrowRight size={16} aria-hidden="true" />
        </motion.button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-400">
        Don&apos;t have an account?{' '}
        <Link className="font-medium text-violet-300 transition-colors hover:text-violet-200 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400" to="/signup">
          Sign Up
        </Link>
      </p>
    </AuthLayout>
  )
}

export default LoginPage
