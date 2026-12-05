export const ownerPhotoUrl = (photoId: string) =>
  `/api/photos/${encodeURIComponent(photoId)}?size=display`
