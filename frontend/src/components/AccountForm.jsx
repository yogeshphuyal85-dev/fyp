import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import isEmail from 'validator/lib/isEmail'
import PasswordInput from './PasswordInput'
import LoadingSpinner from './LoadingSpinner'
import { useAuth } from '../context/useAuth'

const bytes = (value) => new TextEncoder().encode(value).length

export default function AccountForm({ mode }) {
  const { t, user, register, login, profile, changePassword } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    password: '',
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [touched, setTouched] = useState({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const editing = mode === 'profile'
  const changing = mode === 'change'
  const creating = mode === 'register'
  const verify = editing && values.email.trim().toLowerCase() !== user.email
  const fields = [
    ...(editing || creating ? ['full_name'] : []),
    ...(!changing ? ['email'] : []),
    ...(changing || verify ? ['current_password'] : []),
    ...(creating || mode === 'login' ? ['password'] : []),
    ...(changing ? ['new_password'] : []),
    ...(changing || creating ? ['confirm_password'] : []),
  ]
  const labels = {
    full_name: t.name,
    email: t.email,
    password: t.password,
    current_password: t.current,
    new_password: t.newPassword,
    confirm_password: t.confirm,
  }
  function validate(key) {
    const v = values[key]
    if (key === 'full_name') {
      const n = [...v.trim()].length
      return n < 2 || n > 100 ? t.invalidName : ''
    }
    if (key === 'email') return isEmail(v.trim()) && v.trim().length <= 255 ? '' : t.invalidEmail
    if (key === 'confirm_password')
      return v && v === (changing ? values.new_password : values.password) ? '' : t.match
    if (key === 'current_password' || mode === 'login') return !v || bytes(v) > 72 ? t.required : ''
    return [...v].length < 8 || bytes(v) > 72 ? t.rule : ''
  }
  async function submit(e) {
    e.preventDefault()
    setTouched({ all: true })
    if (busy || fields.some(validate)) return
    setBusy(true)
    setResult('')
    const data = Object.fromEntries(fields.map((k) => [k, values[k]]))
    try {
      if (changing)
        await changePassword({
          current_password: data.current_password,
          new_password: data.new_password,
        })
      else if (creating) {
        await register(data)
        navigate('/login', { replace: true })
      } else if (editing) {
        await profile(data)
        setValues({
          ...values,
          full_name: data.full_name.trim(),
          email: data.email.trim().toLowerCase(),
          current_password: '',
        })
        setResult('saved')
        setTouched({})
      } else await login(data)
    } catch (err) {
      setResult(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {fields.map((k) => {
        const error = (touched.all || touched[k]) && validate(k)
        const id = mode + '-' + k
        const props = {
          id,
          name: k,
          value: values[k],
          disabled: busy,
          'aria-invalid': !!error,
          'aria-describedby': error ? id + '-error' : undefined,
          onBlur: () => setTouched((old) => ({ ...old, [k]: true })),
          onChange: (e) => {
            setValues({ ...values, [k]: e.target.value })
            setResult('')
          },
        }
        return (
          <div key={k}>
            {k.includes('password') ? (
              <>
                {verify && <p className="mb-2">{t.verify}</p>}
                <PasswordInput
                  {...props}
                  label={labels[k]}
                  strength={k === 'new_password' || (creating && k === 'password')}
                  autoComplete={
                    k === 'current_password' || mode === 'login'
                      ? 'current-password'
                      : 'new-password'
                  }
                />
              </>
            ) : (
              <label>
                {labels[k]}
                <input
                  {...props}
                  required
                  type={k === 'email' ? 'email' : 'text'}
                  autoComplete={k === 'email' ? 'email' : 'name'}
                />
              </label>
            )}
            {error && (
              <p role="alert" id={id + '-error'}>
                {error}
              </p>
            )}
          </div>
        )
      })}
      {result && <p role={result === 'saved' ? 'status' : 'alert'}>{t[result] || t.failed}</p>}
      <button disabled={busy} className="primary w-full" type="submit">
        {busy ? (
          <LoadingSpinner />
        ) : (
          <>
            {editing ? t.save : t[mode]}
            <ArrowRight size={18} />
          </>
        )}
      </button>
    </form>
  )
}
