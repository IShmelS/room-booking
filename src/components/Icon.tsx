const PATHS = {
  left: 'M12 4.5 6.5 10l5.5 5.5',
  right: 'M8 4.5 13.5 10 8 15.5',
  calendar: 'M3.5 4.5h13v12h-13zM3.5 8h13M7 2.5v3M13 2.5v3',
  book: 'M3.5 4.5h13v12h-13zM3.5 8h13M7 2.5v3M13 2.5v3M7.2 12.2l2 2 3.6-3.8',
  save: 'M4 10.5l4 4 8-9',
  close: 'M5 5l10 10M15 5 5 15',
  delete: 'M3.5 5.5h13M7.5 5.5v-2.5h5v2.5M5 5.5l.8 11h8.4l.8-11M8.5 8.5v5M11.5 8.5v5',
  keep: 'M7.5 4 4 7.5 7.5 11M4 7.5h7.5a4 4 0 0 1 0 8H7.5',
  retry: 'M15.5 8.5a6 6 0 1 0 .3 3M16 4.5v4h-4',
  edit: 'M4 16l.7-3.2 8.6-8.6 2.5 2.5-8.6 8.6zM11.5 6l2.5 2.5',
  plus: 'M10 5v10M5 10h10',
}

/** For the eye only: the text next to it, or the aria-label of the button, says what it does. */
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
)
