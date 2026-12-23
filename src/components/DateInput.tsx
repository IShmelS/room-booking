import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  onChange: (date: string) => void
}

/** A typed date applies on blur or Enter, a date from the calendar popup at once. */
export function DateInput({ value, onChange, ...rest }: Props) {
  const input = useRef<HTMLInputElement>(null)
  // True only while a key is down. A change without a key is a pick in the calendar popup.
  const keyed = useRef(false)

  useLayoutEffect(() => {
    input.current!.value = value
  }, [value])

  const apply = () => {
    const el = input.current!
    // Empty, incomplete (a half-typed year is 0002) or a year of more than 4 digits: keep the old date.
    if (el.value.length === 10 && el.value >= '1000' && el.value !== value) onChange(el.value)
    else el.value = value
  }

  return (
    <input
      {...rest}
      ref={input}
      type="date"
      defaultValue={value}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply()
        else keyed.current = true
      }}
      onKeyUp={() => {
        keyed.current = false
      }}
      onChange={() => {
        if (!keyed.current) apply()
      }}
      onBlur={() => {
        keyed.current = false
        apply()
      }}
    />
  )
}
