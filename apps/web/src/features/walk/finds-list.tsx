import { useId } from 'react'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import type { FindsListProps } from './finds-list.types'
import { findsHeadingOf } from './finds-list.utils'

export const FindsList = ({ finds, openFindId, onOpen }: FindsListProps) => {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="type-heading">
        {findsHeadingOf(finds.length)}
      </h2>
      <ul className="flex flex-col">
        {finds.map(({ id, title, contents }) => (
          <li key={id}>
            <Item asChild size="sm">
              <button
                type="button"
                aria-current={id === openFindId ? 'true' : undefined}
                onClick={() => onOpen(id)}
                className="w-full cursor-pointer text-left aria-[current=true]:bg-accent"
              >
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
              </button>
            </Item>
          </li>
        ))}
      </ul>
    </section>
  )
}
