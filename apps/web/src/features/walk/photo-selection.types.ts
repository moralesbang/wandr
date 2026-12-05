export type PreparedPhoto = { kind: 'selected'; file: File } | { kind: 'invalid'; message: string }

export type PhotoSelection =
  | { kind: 'empty' }
  | { kind: 'preparing' }
  | { kind: 'invalid'; message: string }
  | { kind: 'selected'; file: File; url: string }

export type FindPhotoState =
  | PhotoSelection
  | { kind: 'uploading'; url: string }
  | { kind: 'failed'; url: string; retry?: () => void }
