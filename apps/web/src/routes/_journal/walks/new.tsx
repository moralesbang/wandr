import { createFileRoute } from '@tanstack/react-router'
import { NewWalkScreen } from '@/features/walk/new-walk-screen'

export const Route = createFileRoute('/_journal/walks/new')({
  staticData: { title: 'New walk' },
  component: NewWalkScreen,
})
