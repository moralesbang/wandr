// Why: SPEC-walk-screen D4
export const detailFields = [
  {
    name: 'title',
    label: 'Title',
    type: 'text',
    className:
      'type-title md:type-display h-auto border-transparent bg-transparent px-0 hover:border-input focus-visible:px-3 md:px-0',
  },
  {
    name: 'date',
    label: 'Date',
    type: 'date',

    className: undefined,
  },
] as const

export const detailNames = detailFields.map(({ name }) => name)
