export type OpenFindProps = {
  walkId: string
  find: { id: string; title: string; note: string | null }
  onClose: () => void
}
