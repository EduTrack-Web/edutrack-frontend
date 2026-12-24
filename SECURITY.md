# Chính sách bảo mật

## Phiên bản được hỗ trợ

Chỉ bản mới nhất trên nhánh `main` (đang triển khai) được sửa lỗi bảo mật.

## Cách báo cáo lỗ hổng

Vui lòng **không** mô tả lỗ hổng trong Issue, Pull Request hay nơi công khai khác.

1. Mở tab **Security** của repository và chọn **Report a vulnerability** để gửi báo cáo riêng cho nhóm.
2. Nếu không thấy nút này, tạo một Issue chỉ đề nghị được liên hệ riêng, không kèm chi tiết kỹ thuật.

Báo cáo nên có: mô tả và mức ảnh hưởng, các bước tái hiện, chức năng hoặc API liên quan, phiên bản hoặc commit, đề xuất khắc phục (nếu có).

Đây là đồ án sinh viên nên không có chương trình thưởng. Nhóm cố gắng xác nhận đã nhận báo cáo trong 7 ngày và thông báo khi đã sửa. Vui lòng chờ bản sửa được triển khai trước khi công bố.

## Phạm vi kiểm thử

- Chỉ thử trên bản chạy local của bạn, hoặc bằng tài khoản do chính bạn tạo.
- Không truy cập, sửa hay xóa dữ liệu của người khác.
- Không kiểm thử tải, tấn công từ chối dịch vụ, gửi thư rác hay quét tự động cường độ cao trên hệ thống thật.

## Lưu ý cho frontend

- Mọi biến `VITE_*` được đóng gói vào mã chạy trên trình duyệt, nên không đặt khóa bí mật vào đó.
- Phiên đăng nhập nằm trong cookie HttpOnly do backend cấp; frontend không lưu token đăng nhập.
- Kiểm tra quyền được thực hiện ở backend. Lỗ hổng phía API xin báo tại repository [edutrack-backend](https://github.com/EduTrack-Web/edutrack-backend/security).
