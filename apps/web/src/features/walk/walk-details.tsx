import type { WalkDetailsProps } from './walk-details.types'

export const WalkDetails = ({ walk }: WalkDetailsProps) => (
  <div className="flex flex-col gap-1 px-4 py-3 md:col-start-2 md:row-start-1 md:pt-16">
    <h1 className="type-title md:type-display">{walk.title}</h1>
    <p className="type-body text-muted-foreground">{walk.date}</p>
  </div>
)
