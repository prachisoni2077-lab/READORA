function AuthField({
  autoComplete,
  error,
  id,
  label,
  name,
  onChange,
  placeholder,
  required = true,
  trailing,
  type = 'text',
  value,
}) {
  const errorId = `${id}-error`

  return (
    <div className="space-y-2">
      <label className="block text-[13px] font-medium text-zinc-200" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          autoComplete={autoComplete}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          className={`h-12 w-full rounded-xl border bg-[#0c0d13]/80 px-3.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-400/15 ${
            error ? 'border-rose-400/60' : 'border-white/[0.09]'
          } ${trailing ? 'pr-12' : ''}`}
          id={id}
          name={name}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          type={type}
          value={value}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {trailing}
          </div>
        )}
      </div>
      {error && (
        <p className="text-xs leading-5 text-rose-300" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default AuthField
