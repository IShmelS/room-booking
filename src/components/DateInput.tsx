import { useLayoutEffect, useRef } from 'react'

type Props = { id: string; value: string; disabled?: boolean; onChange: (date: string) => void }

/** A typed date applies on blur or Enter, a date from the calendar popup at once. */
export function DateInput({ value, onChange, ...rest }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const typing = useRef(false)

  useLayoutEffect(() => {
    input.current!.value = value
  }, [value])

  const apply = () => {
    const el = input.current!
    typing.current = false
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
        else if (/^(\d|Arrow(Up|Down)|Backspace|Delete)$/.test(e.key) && !e.altKey) typing.current = true
      }}
      onChange={() => {
        if (!typing.current) apply()
      }}
      onBlur={() => {
        if (typing.current) apply()
      }}
    />
  )
}
