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
    title: '1. Chấp nhận điều khoản',
    paragraphs: [
      'Khi truy cập hoặc sử dụng nền tảng EduTrack (https://edutracksystem.site), bạn đồng ý tuân thủ các Điều khoản dịch vụ này. Nếu bạn không đồng ý với bất kỳ phần nào, vui lòng ngừng sử dụng dịch vụ.',
    ],
  },
  {
    title: '2. Tài khoản người dùng',
    bullets: [
      'Bạn chịu trách nhiệm bảo mật thông tin đăng nhập, mật khẩu và các phiên hoạt động trên tài khoản của mình.',
      'Thông tin đăng ký cần chính xác và không mạo danh cá nhân hoặc tổ chức khác.',
      'Bạn có thể bật xác thực 2 bước (2FA) hoặc thu hồi các phiên đăng nhập bất thường trong trang Tài khoản.',
    ],
  },
  {
    title: '3. Quy tắc sử dụng hợp lệ',
    bullets: [
      'Không đăng tải, gửi hoặc chia sẻ nội dung vi phạm pháp luật, quấy rối, spam, lừa đảo hoặc chứa mã độc.',
      'Không tìm cách dò quét, khai thác lỗ hổng, vượt quyền truy cập hoặc gây quá tải cho hệ thống.',
      'EduTrack có quyền tạm khóa hoặc gỡ bỏ nội dung/tài khoản vi phạm nghiêm trọng để bảo vệ cộng đồng người dùng.',
    ],
  },
  {
    title: '4. Tích hợp bên thứ ba (Google OAuth & Google Calendar)',
    paragraphs: [
      'Khi bạn chủ động kết nối Google Lịch, việc sử dụng dữ liệu sẽ đồng thời chịu sự điều chỉnh của Chính sách quyền riêng tư của EduTrack và Điều khoản dịch vụ của Google. Bạn có thể ngắt kết nối bất kỳ lúc nào.',
    ],
  },
  {
    title: '5. Quyền sở hữu nội dung',
    paragraphs: [
      'Bạn giữ quyền sở hữu đối với lịch trình, ghi chú và tài liệu do bạn tự tạo trên EduTrack. Bạn cấp cho hệ thống quyền lưu trữ, đồng bộ và hiển thị nội dung đó phục vụ đúng chức năng bạn sử dụng và chia sẻ.',
    ],
  },
  {
    title: '6. Giới hạn trách nhiệm & Thay đổi điều khoản',
    paragraphs: [
      'EduTrack được cung cấp theo nguyên trạng nhằm phục vụ học tập và quản lý cá nhân. Chúng tôi nỗ lực duy trì tính ổn định nhưng không đảm bảo dịch vụ không bao giờ gián đoạn. Các điều khoản này có thể được cập nhật theo thời gian và sẽ được công bố ngay trên trang này.',
    ],
  },
  {
    title: '7. Liên hệ',
    paragraphs: [
      `Mọi thắc mắc về Điều khoản dịch vụ, vui lòng liên hệ: ${CONTACT_EMAIL}.`,
    ],
  },
]

const EN_SECTIONS: readonly LegalSection[] = [
  {
    title: '1. Acceptance of Terms',
    paragraphs: [
      'By accessing or using EduTrack (https://edutracksystem.site), you agree to be bound by these Terms of Service. If you do not agree, please discontinue use of the service.',
    ],
  },
  {
    title: '2. User Accounts',
    bullets: [
      'You are responsible for safeguarding your login credentials and all activity under your account.',
      'Account information must be accurate and must not impersonate any other person or organization.',
      'You may enable two-factor authentication (2FA) and revoke unrecognized sessions anytime in Account settings.',
    ],
  },
  {
    title: '3. Acceptable Use',
    bullets: [
      'Do not post, send, or share unlawful, harassing, spam, deceptive, or malicious content.',
      'Do not attempt to probe, exploit vulnerabilities, bypass access controls, or overload the service.',
      'EduTrack reserves the right to remove violating content or suspend accounts that breach these rules.',
    ],
  },
  {
    title: '4. Third-Party Integrations (Google OAuth & Google Calendar)',
    paragraphs: [
      "When you choose to connect Google Calendar, your use is also governed by EduTrack's Privacy Policy and Google's Terms of Service. You can disconnect your integration at any time.",
    ],
  },
  {
    title: '5. User Content',
    paragraphs: [
      'You retain ownership of the schedules, notes, and materials you create on EduTrack. You grant EduTrack the limited permission necessary to store, synchronize, and display that content to provide the features and sharing options you choose.',
    ],
  },
  {
    title: '6. Disclaimer & Updates',
    paragraphs: [
      'EduTrack is provided "as is" for academic and personal productivity use. While we strive for reliability, uninterrupted availability is not guaranteed. We may update these terms from time to time and will post revisions on this page.',
    ],
  },
  {
    title: '7. Contact',
    paragraphs: [
      `For questions about these Terms of Service, please contact: ${CONTACT_EMAIL}.`,
    ],
  },
]

export function TermsOfServicePage() {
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
            {isEn ? 'Terms of Service' : 'Điều khoản dịch vụ'}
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
            to="/privacy-policy"
          >
            {isEn ? 'Privacy Policy →' : 'Chính sách quyền riêng tư →'}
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
