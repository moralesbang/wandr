export function playBackdrop(video: HTMLVideoElement | null, reduceMotion: boolean): void {
  if (!video) return
  video.muted = true
  if (reduceMotion) {
    video.pause()
    return
  }
  video.play().catch(() => undefined)
}
