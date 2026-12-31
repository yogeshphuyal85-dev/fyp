import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function PasswordInput({ id, label, strength, ...props }) {
  const [visible, setVisible] = useState(false)
  const { t } = useAuth()
  const value = props.value
  const score =
    ([...value].length >= 12 ? 1 : 0) + (/[\p{L}]/u.test(value) && /[^\p{L}]/u.test(value) ? 1 : 0)
  const level = [...value].length < 8 ? 0 : score
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input {...props} id={id} className="pr-12" required type={visible ? 'text' : 'password'} />
        <button
          type="button"
          aria-label={visible ? t.hide : t.show}
          className="absolute right-0 inset-y-0 px-4 text-[#506558]"
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {strength && (
        <div className="text-xs mt-2 text-[#53665b]">
          {value && (
            <div className="flex gap-2 items-center mb-1">
              <meter min="0" max="3" value={level + 1} />
              {[t.weak, t.fair, t.strong][level]}
            </div>
          )}
          {t.rule}
        </div>
      )}
    </div>
  )
}
