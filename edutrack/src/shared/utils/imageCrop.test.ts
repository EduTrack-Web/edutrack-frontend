import { describe, expect, it } from 'vitest'

import { cropRectangle, displaySize, INITIAL_CROP, MAX_ZOOM, moveCrop, zoomCrop } from '@/shared/utils/imageCrop'

const landscape = { width: 800, height: 400 }

describe('imageCrop', () => {
  it('mặc định lấy ô vuông lớn nhất ở giữa ảnh', () => {
    expect(cropRectangle(landscape, INITIAL_CROP)).toEqual({ left: 200, top: 0, side: 400 })
    expect(displaySize(landscape, 1)).toEqual({ width: 2, height: 1 })
  })

  it('kéo ảnh không để lộ khoảng trống ngoài ảnh', () => {
    const right = moveCrop(landscape, INITIAL_CROP, 9, 9)
    expect(right).toEqual({ zoom: 1, x: 0.5, y: 0 })
    expect(cropRectangle(landscape, right)).toEqual({ left: 0, top: 0, side: 400 })
    expect(cropRectangle(landscape, moveCrop(landscape, INITIAL_CROP, -9, 0)).left).toBe(400)
  })

  it('phóng to giữ nguyên tâm đang nhìn và không vượt giới hạn', () => {
    const zoomed = zoomCrop(landscape, moveCrop(landscape, INITIAL_CROP, 0.25, 0), 2)
    expect(zoomed).toEqual({ zoom: 2, x: 0.5, y: 0 })
    expect(cropRectangle(landscape, zoomed)).toEqual({ left: 200, top: 100, side: 200 })
    expect(zoomCrop(landscape, INITIAL_CROP, 99).zoom).toBe(MAX_ZOOM)
    expect(zoomCrop(landscape, INITIAL_CROP, 0).zoom).toBe(1)
  })

  it('thu nhỏ lại thì kéo ảnh về trong khung', () => {
    const corner = moveCrop(landscape, zoomCrop(landscape, INITIAL_CROP, 4), 9, 9)
    const reset = zoomCrop(landscape, corner, 1)
    expect(reset.y).toBe(0)
    const rect = cropRectangle(landscape, reset)
    expect(rect.left).toBeGreaterThanOrEqual(0)
    expect(rect.left + rect.side).toBeLessThanOrEqual(800)
  })
})
