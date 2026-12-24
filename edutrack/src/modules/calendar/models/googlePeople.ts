const CALENDAR_ADDRESS_REGEX = /@(group\.(v\.)?|holiday\.|import\.)calendar\.google\.com$/i

interface GooglePerson { email?: string; displayName?: string }

// Google ghi người tổ chức là địa chỉ của lịch phụ; hiện tài khoản đã tạo thay thế.
export const resolveGooglePeople = (source: { organizer?: GooglePerson; creator?: GooglePerson; accountEmail?: string }) => {
  const organizer = CALENDAR_ADDRESS_REGEX.test(source.organizer?.email ?? '')
    ? (source.creator ?? { email: source.accountEmail })
    : source.organizer
  const creator = source.creator && source.creator.email !== organizer?.email ? source.creator : undefined
  return { organizer, creator }
}
