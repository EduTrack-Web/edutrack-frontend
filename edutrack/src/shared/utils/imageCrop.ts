export interface ImageSize {
  width: number
  height: number
}

// x and y move the image away from the centre, in units of the crop frame.
export interface CropState {
  zoom: number
  x: number
  y: number
}

export const MIN_ZOOM = 1
export const MAX_ZOOM = 5
export const INITIAL_CROP: CropState = { zoom: MIN_ZOOM, x: 0, y: 0 }

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

export const displaySize = (image: ImageSize, zoom: number): ImageSize => {
  const shortEdge = Math.min(image.width, image.height)
  return { width: (image.width / shortEdge) * zoom, height: (image.height / shortEdge) * zoom }
}

export const moveCrop = (image: ImageSize, crop: CropState, dx: number, dy: number): CropState => {
  const shown = displaySize(image, crop.zoom)
  const limitX = (shown.width - 1) / 2
  const limitY = (shown.height - 1) / 2
  return { zoom: crop.zoom, x: clamp(crop.x + dx, -limitX, limitX), y: clamp(crop.y + dy, -limitY, limitY) }
}

export const zoomCrop = (image: ImageSize, crop: CropState, nextZoom: number): CropState => {
  const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)
  const ratio = zoom / crop.zoom
  return moveCrop(image, { zoom, x: crop.x * ratio, y: crop.y * ratio }, 0, 0)
}

export const cropRectangle = (image: ImageSize, crop: CropState): { left: number; top: number; side: number } => {
  const shortEdge = Math.min(image.width, image.height)
  const side = shortEdge / crop.zoom
  return {
    left: image.width / 2 - crop.x * side - side / 2,
    top: image.height / 2 - crop.y * side - side / 2,
    side,
  }
}
