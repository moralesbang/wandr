export type FindRow = { id: string; title: string; contents: string }

export type FindsListProps = {
  finds: readonly FindRow[]
  openFindId: string | null
  onOpen: (findId: string) => void
}
