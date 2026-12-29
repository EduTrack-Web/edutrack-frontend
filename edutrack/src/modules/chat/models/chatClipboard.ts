type ClipboardLike = Pick<DataTransfer, 'getData'> & { files: ArrayLike<File> }

const pad = (value: number): string => String(value).padStart(2, '0')

const timestamp = (date: Date): string =>
  `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`

// Word và Excel kèm ảnh chụp của chính đoạn chữ, khi đó ưu tiên dán chữ.
export const filesFromClipboard = (clipboard: ClipboardLike | null, now = new Date()): File[] => {
  const files = Array.from(clipboard?.files ?? [])
  if (!clipboard || files.length === 0) return []
  if (clipboard.getData('text/plain').trim() && clipboard.getData('text/html')) return []
  return files.map((file, index) => {
    const extension = /^image\.(\w+)$/i.exec(file.name)?.[1]
    if (!extension) return file
    const suffix = files.length > 1 ? `-${index + 1}` : ''
    return new File([file], `image-${timestamp(now)}${suffix}.${extension.toLowerCase()}`, {
      type: file.type,
      lastModified: now.getTime(),
    })
  })
}
