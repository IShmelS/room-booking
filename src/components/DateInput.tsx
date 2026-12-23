import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'
import { isFullDate } from './bookingText'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  onChange: (date: string) => void
  /** Leave a date that is not complete in the field: the form shows an error for it. */
  keepInvalid?: boolean
}

/** A typed date applies on blur or Enter, a date from the calendar popup at once. */
export function DateInput({ value, onChange, keepInvalid, ...rest }: Props) {
  const input = useRef<HTMLInputElement>(null)
  // True only while a key is down. A change without a key is a pick in the calendar popup.
  const keyed = useRef(false)

  useLayoutEffect(() => {
    input.current!.value = value
  }, [value])

  const apply = () => {
    const el = input.current!
    if (isFullDate(el.value) && el.value !== value) onChange(el.value)
    else if (!keepInvalid) el.value = value // to set the value would also erase the typed text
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
