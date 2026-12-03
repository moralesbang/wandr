import type { OpenFindProps } from './open-find.types'

export const OpenFind = ({ find }: OpenFindProps) => (
  <section aria-labelledby="open-find-title" className="flex flex-col gap-2">
    <h2 id="open-find-title" className="type-title">
      {find.title}
    </h2>
    {find.note && <p className="whitespace-pre-wrap">{find.note}</p>}
  </section>
)
