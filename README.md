# edutrack-frontend

Giao diện web của EduTrack, viết bằng React, TypeScript, Vite và Tailwind CSS. Mã nguồn nằm trong thư mục `edutrack/`.

## Chạy local

```
cd edutrack
npm ci
npm run dev
```

Cần backend đang chạy. Địa chỉ API đặt bằng `VITE_API_BASE_URL` (xem `.env.example`).

## Scripts

- `npm run dev`: chạy máy chủ phát triển.
- `npm run build`: kiểm tra kiểu và đóng gói.
- `npm run lint`: phân tích tĩnh bằng ESLint.
- `npm test`: kiểm thử đơn vị bằng Vitest.
- `npm run test:coverage`: kiểm thử kèm báo cáo độ phủ.
