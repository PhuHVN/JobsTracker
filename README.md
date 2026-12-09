# JobTracker

Ứng dụng frontend bằng React, Vite, JavaScript, Tailwind CSS, thành phần shadcn/ui và Lucide. Phân tích JD, trích xuất tech stack và tóm tắt công ty kèm nguồn. Lịch sử, đánh dấu và nhà cung cấp đã chọn lưu trong LocalStorage.

## Chạy trên máy

```sh
npm ci
npm run dev
```

Mở URL Vite in ra và đăng nhập admin. Chọn một mục trong **Thử với JD mẫu** để chạy ngay với dữ liệu JSON tích hợp.

## Đăng nhập admin

Sao chép `.env.example` sang `.env.local`, đặt `VITE_ADMIN_USERNAME` và điền chuỗi SHA-256 dạng hex của mật khẩu vào `VITE_ADMIN_PASSWORD_SHA256`. Khởi động lại Vite sau khi đổi cấu hình. Phiên đăng nhập được lưu theo tab bằng SessionStorage.

Đây là cổng đăng nhập cho bản demo frontend. Tên đăng nhập và mã băm có trong bundle trình duyệt. Để bảo vệ dữ liệu khi triển khai thực tế, cần xác thực phía máy chủ.

## Phân tích JD thật

1. Mở **Cài đặt**, chọn **GPT**, **Gemini** hoặc **Claude**, dán API key tương ứng rồi bấm **Lưu cài đặt**. App tự chọn model và endpoint. LocalStorage giữ key riêng cho từng nhà cung cấp qua các lần mở app và đăng xuất. Để bỏ một key, xóa nội dung ô của nhà cung cấp đó rồi lưu.
2. Dán link tin tuyển dụng. App thử đọc nội dung trang trực tiếp từ trình duyệt. Với nguồn chặn CORS, cần đăng nhập hoặc chỉ hiển thị JD sau khi chạy JavaScript, dùng tab **Dán nội dung JD** và thêm link nguồn nếu có.
3. Tùy chọn thêm link giới thiệu công ty. Nếu trang JD công bố URL của bên tuyển dụng trong dữ liệu cấu trúc, app cũng thử đọc URL đó. Thông tin công ty dựa trên nội dung app đọc được và nguồn được ghi trong kết quả.

Nội dung được gửi trực tiếp từ trình duyệt đến nhà cung cấp đã chọn. Một số cấu hình tổ chức Claude chặn gọi API từ trình duyệt. [Tài liệu xác thực của Claude](https://platform.claude.com/docs/en/manage-claude/authentication)

## Kiểm tra và đóng gói

### Nhận JD bằng tiện ích Chrome / Edge

1. Mở trang quản lý tiện ích (`chrome://extensions` hoặc `edge://extensions`), bật **Developer mode**, chọn **Load unpacked** và chọn thư mục `extension` của dự án.
2. Mở hoặc tải lại JobTracker trong cùng trình duyệt và hồ sơ đã cài tiện ích. Tiện ích nhận diện app trên `http://127.0.0.1` hoặc `http://localhost`, cổng 4175 và 5173.
3. Dán link. Khi Jina gặp trang xác minh, bấm **Mở tin để xác minh**. Lần đầu với một website, cấp quyền đọc cho tên miền đó.
4. Hoàn tất xác minh trong tab tuyển dụng. Giữ tab JobTracker mở. Khi nội dung JD xuất hiện trên cùng nguồn, tiện ích gửi văn bản hiển thị về tab JobTracker đã yêu cầu. Nếu website chuyển sang tên miền khác, dùng link đích để bắt đầu lại. JD chỉ được gửi cho LLM khi bấm **Phân tích chi tiết**.

```sh
npm test
npm run build
```

Vite xuất bản build tĩnh vào `dist/`.
