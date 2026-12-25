# EduTrack Frontend

[![CI/CD](https://github.com/EduTrack-Web/edutrack-frontend/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/EduTrack-Web/edutrack-frontend/actions/workflows/ci-cd.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Giao diện web của **EduTrack**, ứng dụng giúp sinh viên quản lý lịch học, công việc, ghi chú và trao đổi với bạn bè. Đây là đồ án Tiểu luận chuyên ngành của nhóm EduTrack.

- Website: https://edutracksystem.site
- Máy chủ API: [edutrack-backend](https://github.com/EduTrack-Web/edutrack-backend)

## Chức năng

- **Tài khoản:** đăng ký xác minh OTP, đăng nhập bằng tên đăng nhập, email hoặc Google, xác thực hai bước, quên mật khẩu, quản lý hồ sơ.
- **Lịch:** nhiều chế độ xem, sự kiện lặp, khách mời, chia sẻ lịch, đồng bộ Google Lịch, âm lịch, ngày lễ Việt Nam, tạo lịch bằng trợ lý AI.
- **Ghi chú:** soạn thảo định dạng, thẻ, chia sẻ, bình luận, thùng rác, liên kết với sự kiện.
- **Trò chuyện:** bạn bè, chat riêng và nhóm, bình chọn, ghim, tệp đính kèm, thông báo thời gian thực.
- **Thống kê và quản trị:** tổng quan, xuất báo cáo, quản lý người dùng và báo cáo vi phạm.
- **Giao diện:** tiếng Việt và tiếng Anh, chế độ sáng và tối, hỗ trợ màn hình hẹp.

## Công nghệ

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TipTap, Socket.IO client, Vitest.

## Cấu trúc thư mục

Mã nguồn nằm trong `edutrack/`, tổ chức theo MVVM và module nghiệp vụ.

```
edutrack/src/
  app/       khởi tạo ứng dụng và định tuyến
  modules/   mỗi module nghiệp vụ một thư mục
  shared/    thành phần và tiện ích dùng chung
  assets/    hình ảnh
```

## Chạy local

Cần Node.js 22 và [backend](https://github.com/EduTrack-Web/edutrack-backend) đang chạy.

```
cd edutrack
npm ci
npm run dev
```

Sao chép `.env.example` thành `.env` và đặt `VITE_API_BASE_URL` trỏ tới API, ví dụ `http://localhost:8888/api/v1`. Backend phải khai báo origin của frontend trong `CLIENT_ORIGINS`.

## Scripts

- `npm run dev`: chạy máy chủ phát triển.
- `npm run build`: kiểm tra kiểu và đóng gói.
- `npm run preview`: xem bản đã đóng gói.
- `npm run lint`: phân tích tĩnh bằng ESLint.
- `npm test`: kiểm thử đơn vị bằng Vitest.
- `npm run test:coverage`: kiểm thử kèm báo cáo độ phủ.

Kiểm thử E2E bằng Playwright nằm ở repository backend.

## CI/CD

GitHub Actions kiểm tra mã khi mở Pull Request vào `develop`, `main` và khi push lên `main`; chỉ `main` được triển khai. Chi tiết trong [ci-cd.yml](.github/workflows/ci-cd.yml).

## Đóng góp và bảo mật

Quy trình đóng góp: [CONTRIBUTING.md](CONTRIBUTING.md). Báo lỗ hổng bảo mật: [SECURITY.md](SECURITY.md).

## Nhóm thực hiện

- Phạm Thị Tuyết Minh
- Cáp Thanh Nhàn

## Giấy phép

Phát hành theo [giấy phép MIT](LICENSE).
