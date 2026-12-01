import { useId } from 'react'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import type { FindsListProps } from './finds-list.types'
import { findsHeadingOf } from './finds-list.utils'

export const FindsList = ({ finds }: FindsListProps) => {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="type-heading">
        {findsHeadingOf(finds.length)}
      </h2>
      <ul className="flex flex-col">
        {finds.map(({ id, title, contents }) => (
          <li key={id}>
            <Item size="sm">
              <ItemMedia>
                <span
                  aria-hidden
                  className="size-4 rounded-full border-2 border-find-foreground bg-find shadow-map-marker"
                />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{title}</ItemTitle>
                <ItemDescription>{contents}</ItemDescription>
              </ItemContent>
            </Item>
          </li>
        ))}
      </ul>
    </section>
  )
}
