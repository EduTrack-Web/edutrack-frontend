import { useCallback, useState } from 'react'

import { ImageCropDialog } from '@/shared/components/ImageCropDialog'

interface CropRequest {
  file: File
  imageUrl: string
  resolve: (croppedFile: File | null) => void
}

export function useImageCrop() {
  const [request, setRequest] = useState<CropRequest | null>(null)

  const cropImage = useCallback(
    (file: File) => new Promise<File | null>((resolve) => {
      setRequest({ file, imageUrl: URL.createObjectURL(file), resolve })
    }),
    [],
  )

  const finish = (croppedFile: File | null) => {
    if (!request) return
    URL.revokeObjectURL(request.imageUrl)
    setRequest(null)
    request.resolve(croppedFile)
  }

  return {
    cropImage,
    cropDialog: request ? <ImageCropDialog file={request.file} imageUrl={request.imageUrl} onClose={finish} /> : null,
  }
}
