import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Info, LoaderCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import AuthField from '../components/AuthField.jsx'
import AuthLayout from '../components/AuthLayout.jsx'
import { isValidEmail } from '../utils/authValidation.js'

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: 'Not set' }

  let score = 1
  if (password.length >= 8) score += 1
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1

  return {
    score,
    label: score < 2 ? 'Weak' : score < 4 ? 'Good' : 'Strong',
  }
}

function SignupPage() {
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const passwordStrength = getPasswordStrength(values.password)

  function updateField(event) {
    const { checked, name, type, value } = event.target
    const nextValue = type === 'checkbox' ? checked : value

    setValues((current) => ({ ...current, [name]: nextValue }))
    setErrors((current) => ({
      ...current,
      [name]: '',
      ...(name === 'password' ? { confirmPassword: '' } : {}),
    }))
    setMessage('')
  }

  function validate() {
    const nextErrors = {}

    if (!values.fullName.trim()) {
      nextErrors.fullName = 'Enter your full name.'
    }

    if (!values.email.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (!isValidEmail(values.email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!values.password) {
      nextErrors.password = 'Create a password.'
    } else if (values.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    }

    if (!values.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.'
    } else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    if (!values.termsAccepted) {
      nextErrors.termsAccepted = 'Please agree to the Terms and Conditions.'
    }

    return nextErrors
  }

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
      setMessage(
        'Authentication will be connected in a later development phase. No account was created, and your details were not sent or saved.',
      )
    }, 350)
  }

  function passwordToggle(isVisible, setIsVisible, label) {
    return (
      <button
        aria-label={`${isVisible ? 'Hide' : 'Show'} ${label}`}
        aria-pressed={isVisible}
        className="grid size-9 place-items-center rounded-lg text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-400"
        onClick={() => setIsVisible((visible) => !visible)}
        type="button"
      >
        {isVisible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      </button>
    )
  }

  return (
    <AuthLayout pageName="Create account">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300">READORA ACCOUNT</p>
        <h2 className="mt-3 text-3xl font-medium tracking-[-0.06em] text-white">Create your account</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Start exploring your documents with Readora.
        </p>
      </div>

      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <AuthField
          autoComplete="name"
          error={errors.fullName}
          id="signup-name"
          label="Full name"
          name="fullName"
          onChange={updateField}
          placeholder="Your name"
          value={values.fullName}
        />
        <AuthField
          autoComplete="email"
          error={errors.email}
          id="signup-email"
          label="Email address"
          name="email"
          onChange={updateField}
          placeholder="you@example.com"
          type="email"
          value={values.email}
        />
        <AuthField
          autoComplete="new-password"
          error={errors.password}
          id="signup-password"
          label="Password"
          name="password"
          onChange={updateField}
          placeholder="At least 8 characters"
          trailing={passwordToggle(showPassword, setShowPassword, 'password')}
          type={showPassword ? 'text' : 'password'}
          value={values.password}
        />
        <div className="-mt-2 flex items-center gap-3" aria-live="polite">
          <span className="flex flex-1 gap-1.5" aria-label={`Password strength: ${passwordStrength.label}`}>
            {[1, 2, 3, 4].map((level) => (
              <span
                key={level}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  level <= passwordStrength.score
                    ? passwordStrength.score >= 4
                      ? 'bg-emerald-400'
                      : passwordStrength.score >= 3
                        ? 'bg-violet-400'
                        : 'bg-amber-400'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </span>
          <span className="text-[10px] text-zinc-500">
            {values.password ? `Strength: ${passwordStrength.label}` : 'Password strength'}
          </span>
        </div>
        <AuthField
          autoComplete="new-password"
          error={errors.confirmPassword}
          id="signup-confirm-password"
          label="Confirm password"
          name="confirmPassword"
          onChange={updateField}
          placeholder="Enter your password again"
          trailing={passwordToggle(showConfirmPassword, setShowConfirmPassword, 'confirm password')}
          type={showConfirmPassword ? 'text' : 'password'}
          value={values.confirmPassword}
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-zinc-400">
            <input
              checked={values.termsAccepted}
              className="mt-0.5 size-4 shrink-0 accent-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
              name="termsAccepted"
              onChange={updateField}
              type="checkbox"
            />
            <span>I agree to the Terms and Conditions.</span>
          </label>
          {errors.termsAccepted && (
            <p className="mt-1.5 text-xs leading-5 text-rose-300" role="alert">
              {errors.termsAccepted}
            </p>
          )}
        </div>

        {message && (
          <p className="flex items-start gap-2.5 rounded-xl border border-blue-300/15 bg-blue-300/[0.06] px-3.5 py-3 text-xs leading-5 text-blue-100/90" role="status">
            <Info className="mt-0.5 shrink-0 text-blue-300" size={15} aria-hidden="true" />
            <span>{message}</span>
          </p>
        )}

        <motion.button
          aria-busy={isSubmitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(106,78,226,0.24)] transition-shadow hover:shadow-[0_10px_34px_rgba(106,78,226,0.36)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300 disabled:cursor-wait disabled:opacity-80"
          disabled={isSubmitting}
          type="submit"
          whileHover={isSubmitting ? undefined : { y: -1 }}
          whileTap={isSubmitting ? undefined : { scale: 0.99 }}
        >
          {isSubmitting ? (
            <>
              Checking details
              <LoaderCircle className="animate-spin" size={16} aria-hidden="true" />
            </>
          ) : (
            <>
              Create Account
              <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </motion.button>
      </form>

      <p className="mt-5 text-center text-sm text-zinc-400">
        Already have an account?{' '}
        <Link className="font-medium text-violet-300 transition-colors hover:text-violet-200 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400" to="/login">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  )
}

export default SignupPage
