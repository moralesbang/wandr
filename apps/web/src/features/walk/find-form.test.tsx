import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { FindForm } from './find-form'
import type { FindFormProps } from './find-form.types'

const Harness = ({
  onSave,
  ...props
}: Partial<FindFormProps> & { onSave: (note: string) => void }) => {
  const [isSaving, setIsSaving] = useState(false)
  return (
    <FindForm
      isSaving={isSaving}
      failed={false}
      onCancel={() => {}}
      {...props}
      onSave={(note) => {
        setIsSaving(true)
        onSave(note)
      }}
    />
  )
}

const note = () => screen.getByRole('textbox', { name: 'Note' })
const save = () => screen.getByRole('button', { name: 'Save' })
const type = (value: string) => fireEvent.change(note(), { target: { value } })

describe('FindForm', () => {
  test('opens with the note focused and Save disabled with its hint', () => {
    render(<Harness onSave={vi.fn<(note: string) => void>()} />)

    expect(screen.getByText('What did you find?')).toBeVisible()
    expect(note()).toHaveFocus()
    expect(save()).toBeDisabled()
    expect(screen.getByText('Add a note or a photo.')).toBeVisible()
  })

  test('a whitespace-only note counts as empty', async () => {
    const onSave = vi.fn<(note: string) => void>()
    render(<Harness onSave={onSave} />)

    type('   \n ')

    expect(save()).toBeDisabled()
    expect(screen.getByText('Add a note or a photo.')).toBeVisible()
    fireEvent.submit(note().closest('form')!)
    await act(async () => {})
    expect(onSave).not.toHaveBeenCalled()
  })

  test('a note enables Save, drops the hint and is sent trimmed', async () => {
    const onSave = vi.fn<(note: string) => void>()
    render(<Harness onSave={onSave} />)

    type('  Blue door  ')

    expect(save()).toBeEnabled()
    expect(screen.queryByText('Add a note or a photo.')).not.toBeInTheDocument()
    fireEvent.click(save())
    await waitFor(() => expect(onSave).toHaveBeenCalledExactlyOnceWith('Blue door'))
  })

  test('a note over 2000 characters shows the contract message and sends nothing', async () => {
    const onSave = vi.fn<(note: string) => void>()
    render(<Harness onSave={onSave} />)

    type('a'.repeat(2001))
    fireEvent.click(save())
    await act(async () => {})

    expect(screen.getByText('Keep the note under 2000 characters.')).toBeVisible()
    expect(onSave).not.toHaveBeenCalled()
  })

  test('Enter then a click on Save sends once', async () => {
    const onSave = vi.fn<(note: string) => void>()
    render(<Harness onSave={onSave} />)

    type('Blue door')
    fireEvent.submit(note().closest('form')!)
    fireEvent.click(save())

    await waitFor(() => expect(save()).toHaveAttribute('aria-busy', 'true'))
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(save()).toHaveAttribute('aria-busy', 'true')
  })

  test('on failure it shows the alert, keeps the note and retries', async () => {
    const onSave = vi.fn<(note: string) => void>()
    render(<Harness onSave={onSave} failed initialNote="Blue door" />)

    expect(screen.getByText(/Couldn't save/)).toBeVisible()
    expect(note()).toHaveValue('Blue door')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledExactlyOnceWith('Blue door'))
  })
})
