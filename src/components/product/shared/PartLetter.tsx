/**
 * The round letter that marks one part of a widget. PartsGuide draws it on the widget, and articles put the same letter
 * on that part's heading, right before the text: `## <PartLetter letter="A" />Strategy list`.
 * Dark, so it doesn't look like something from the app.
 */
export function PartLetter({ letter }: { letter: string }) {
  return (
    <span
      aria-hidden="true"
      className="mr-2 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 align-middle text-xs font-semibold text-white"
    >
      {letter}
    </span>
  )
}
