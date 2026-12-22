import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Footer } from '@/shared/components/layout/Footer'

const LAST_UPDATED_VI = '22/12/2026'
const LAST_UPDATED_EN = 'December 22, 2026'
const CONTACT_EMAIL = 'support@edutracksystem.site'

interface LegalSection {
  title: string
  paragraphs?: readonly string[]
  bullets?: readonly string[]
}

const VI_SECTIONS: readonly LegalSection[] = [
  {
    title: '1. Giới thiệu',
    paragraphs: [
      'EduTrack (https://edutracksystem.site) là nền tảng hỗ trợ quản lý học tập, lịch trình, ghi chú và trao đổi nhóm. Chính sách quyền riêng tư này giải thích cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân của bạn khi sử dụng dịch vụ.',
    ],
  },
  {
    title: '2. Dữ liệu chúng tôi thu thập',
    bullets: [
      'Thông tin tài khoản: họ tên, tên đăng nhập (username), địa chỉ email, ảnh đại diện (tùy chọn), vai trò sử dụng (sinh viên, học sinh, giảng viên, người đi làm, khác), đơn vị/trường học (tùy chọn) và số điện thoại (nếu bạn tự bổ sung).',
      'Dữ liệu học tập do bạn tạo: sự kiện lịch biểu, nhiệm vụ, ghi chú, thẻ, tệp đính kèm và tin nhắn trò chuyện nhóm/trực tiếp.',
      'Thông tin kỹ thuật & bảo mật phiên đăng nhập: cookie xác thực HttpOnly, mã CSRF, user-agent, địa chỉ IP của phiên làm việc để quản lý thiết bị đang đăng nhập và ngăn chặn truy cập trái phép.',
    ],
  },
  {
    title: '3. Dữ liệu từ Google OAuth & Google Calendar API',
    paragraphs: [
      'Khi bạn chủ động chọn đăng nhập bằng Google hoặc liên kết đồng bộ Google Lịch, EduTrack chỉ yêu cầu các quyền tối thiểu cần thiết:',
    ],
    bullets: [
      'Đăng nhập Google (openid, email, profile): đọc họ tên, địa chỉ email đã xác minh, mã định danh Google và ảnh đại diện để tạo/xác thực tài khoản.',
      'Đồng bộ Google Lịch (https://www.googleapis.com/auth/calendar.events và thông tin danh sách lịch liên quan): đọc, tạo, cập nhật hoặc xóa các sự kiện trên những lịch bạn chủ động chọn đồng bộ giữa EduTrack và Google Calendar.',
      'EduTrack sử dụng kênh Webhook thông báo thay đổi (events.watch) để đồng bộ hai chiều kịp thời khi sự kiện trên Google Calendar được cập nhật.',
    ],
  },
  {
    title: '4. Cam kết tuân thủ Google API Services User Data Policy (Limited Use)',
    paragraphs: [
      'Việc EduTrack sử dụng và chuyển giao thông tin nhận được từ các Google API sang bất kỳ ứng dụng nào khác sẽ tuân thủ nghiêm ngặt Google API Services User Data Policy, bao gồm các yêu cầu về Giới hạn sử dụng (Limited Use).',
    ],
    bullets: [
      'Chúng tôi KHÔNG bán, cho thuê hoặc chia sẻ dữ liệu Google Calendar của bạn cho bên thứ ba vì mục đích quảng cáo hoặc tiếp thị.',
      'Chúng tôi KHÔNG sử dụng dữ liệu Google Calendar để huấn luyện mô hình AI/ML dùng chung cho bên thứ ba.',
      'Con người chỉ xem dữ liệu khi có sự đồng ý rõ ràng của bạn, khi cần xử lý sự cố bảo mật/kỹ thuật theo yêu cầu hỗ trợ, hoặc khi pháp luật bắt buộc.',
    ],
  },
  {
    title: '5. Bảo mật & Lưu trữ dữ liệu',
    bullets: [
      'Mật khẩu được băm bằng thuật toán bcrypt; mã OAuth access/refresh token của Google Calendar được mã hóa trước khi lưu trong cơ sở dữ liệu.',
      'Phiên đăng nhập sử dụng cookie HttpOnly, SameSite phù hợp và bảo vệ CSRF; kết nối trên môi trường production sử dụng HTTPS.',
      'Bạn có thể bật xác thực hai bước (2FA) bằng OTP email và thu hồi các phiên đăng nhập khác ngay trong trang Tài khoản.',
    ],
  },
  {
    title: '6. Quyền của bạn & Xóa dữ liệu',
    bullets: [
      'Chỉnh sửa thông tin cá nhân, tải/xóa ảnh đại diện và xuất lịch (.ics) bất cứ lúc nào.',
      'Ngắt liên kết Google Đăng nhập hoặc hủy đồng bộ Google Lịch bất kỳ lúc nào trong trang Tài khoản / Lịch; bạn cũng có thể thu hồi quyền trực tiếp tại Google Account Permissions (https://myaccount.google.com/permissions).',
      'Xóa vĩnh viễn tài khoản trong mục Cài đặt Tài khoản: hệ thống sẽ xóa thông tin tài khoản, phiên đăng nhập và mã OTP liên quan.',
    ],
  },
  {
    title: '7. Liên hệ',
    paragraphs: [
      `Nếu bạn có câu hỏi hoặc yêu cầu liên quan đến quyền riêng tư và dữ liệu cá nhân, vui lòng liên hệ chúng tôi qua email: ${CONTACT_EMAIL}.`,
    ],
  },
]

const EN_SECTIONS: readonly LegalSection[] = [
  {
    title: '1. Introduction',
    paragraphs: [
      'EduTrack (https://edutracksystem.site) is a study, schedule, notes, and group collaboration platform. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our service.',
    ],
  },
  {
    title: '2. Information We Collect',
    bullets: [
      'Account information: full name, username, email address, optional avatar, user role (student, pupil, teacher, worker, or other), optional school/organization, and optional phone number if you add it.',
      'User-generated content: calendar events, tasks, notes, tags, uploaded attachments, and direct/group chat messages.',
      'Security & session metadata: HttpOnly authentication cookies, CSRF tokens, user-agent, and IP address for active session management and abuse prevention.',
    ],
  },
  {
    title: '3. Google OAuth & Google Calendar API Data',
    paragraphs: [
      'When you choose to sign in with Google or connect Google Calendar sync, EduTrack requests only the minimum permissions required:',
    ],
    bullets: [
      'Google Sign-In (openid, email, profile): reads your name, verified email address, Google account identifier, and profile picture to authenticate your account.',
      'Google Calendar Sync (https://www.googleapis.com/auth/calendar.events and calendar list access): reads, creates, updates, or deletes events strictly for the calendars you explicitly select to sync between EduTrack and Google Calendar.',
      'EduTrack uses Google Calendar push notifications (events.watch) to keep selected calendars synchronized in near real time.',
    ],
  },
  {
    title: '4. Google API Services User Data Policy (Limited Use)',
    paragraphs: [
      "EduTrack's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.",
    ],
    bullets: [
      'We do NOT sell, rent, or transfer your Google user data to third parties for advertising or marketing purposes.',
      'We do NOT use Google Calendar data to train generalized third-party AI/ML models.',
      'We only access data when you explicitly consent, when required to resolve security or technical support issues you report, or when required by law.',
    ],
  },
  {
    title: '5. Security & Data Storage',
    bullets: [
      'Passwords are hashed with bcrypt; Google Calendar OAuth tokens are encrypted before being stored in the database.',
      'Sessions use HttpOnly cookies with CSRF protection, and production traffic is encrypted over HTTPS.',
      'You can enable email-based two-factor authentication (2FA) and revoke active sessions anytime from your Account settings.',
    ],
  },
  {
    title: '6. Your Rights & Data Deletion',
    bullets: [
      'Update your profile details, avatar, and export your calendar (.ics) at any time.',
      'Unlink Google Sign-In or disconnect Google Calendar sync anytime from Account / Calendar settings, or revoke permissions directly at Google Account Permissions (https://myaccount.google.com/permissions).',
      'Permanently delete your account in Account settings, which removes your account record, active sessions, and OTP records.',
    ],
  },
  {
    title: '7. Contact',
    paragraphs: [
      `If you have any questions or requests regarding your privacy or personal data, please contact us at ${CONTACT_EMAIL}.`,
    ],
  },
]

export function PrivacyPolicyPage() {
  const { language } = useTranslation()
  const isEn = language === 'EN'
  const sections = isEn ? EN_SECTIONS : VI_SECTIONS

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pb-10 sm:px-6">
      <article className="content-card space-y-6 p-6 sm:p-8">
        <header className="space-y-2 border-b border-palette-200/70 pb-5 dark:border-white/10">
          <span className="inline-flex items-center rounded-full bg-palette-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-palette-700 dark:bg-white/10 dark:text-palette-200">
            EduTrack Legal
          </span>
          <h1 className="text-2xl font-black tracking-tight text-palette-950 sm:text-3xl dark:text-white">
            {isEn ? 'Privacy Policy' : 'Chính sách quyền riêng tư'}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isEn ? `Last updated: ${LAST_UPDATED_EN}` : `Cập nhật lần cuối: ${LAST_UPDATED_VI}`}
          </p>
        </header>

        <div className="space-y-6">
          {sections.map((section) => (
            <section className="space-y-2.5" key={section.title}>
              <h2 className="text-base font-extrabold text-palette-900 sm:text-lg dark:text-white">
                {section.title}
              </h2>
              {section.paragraphs?.map((text) => (
                <p
                  className="text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                  key={text}
                >
                  {text}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-palette-200/70 pt-5 text-sm dark:border-white/10">
          <Link
            className="font-semibold text-palette-700 hover:underline dark:text-palette-200"
            to="/terms"
          >
            {isEn ? 'Terms of Service →' : 'Điều khoản dịch vụ →'}
          </Link>
          <Link
            className="ml-auto font-semibold text-slate-600 hover:underline dark:text-slate-300"
            to="/"
          >
            {isEn ? 'Back to home' : 'Về trang chủ'}
          </Link>
        </div>
      </article>

      <Footer />
    </div>
  )
}
