import { setWorkerUrl } from 'maplibre-gl'
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw'

// MapLibre looks for its worker file next to its own, which Vite moves. Vite's dev server also
// rewrites every module it serves, and a rewritten worker fails to start. The worker is one
// self-contained file, so it ships as text in the map's chunk and starts from a Blob, the same way
// in development and in production.
setWorkerUrl(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))
