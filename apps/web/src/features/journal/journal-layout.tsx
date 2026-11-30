import { Outlet } from '@tanstack/react-router'

export const JournalLayout = () => (
  <>
    <header className="flex items-center justify-between border-b py-1 pr-1 pl-4">
      <p className="type-heading">Wandr</p>
    </header>
    <main>
      <Outlet />
    </main>
  </>
)
