# Chạy FriendWithPTIT trên máy cá nhân

Máy này có bộ triển khai riêng ở `.local-deploy/` (không commit): PostgreSQL 18 + PostGIS, database `fwp` ở `127.0.0.1:55432`, AI ở `127.0.0.1:8000`, NestJS theo `PORT` trong `backend/.env` (hiện là `3001`), gateway ở `127.0.0.1:8080`. Không dùng database PostgreSQL có sẵn ở cổng 5432. Cấu hình bí mật nằm trong `backend/.env`; không gửi file này cho người khác.

Gateway công khai trang tải APK, ứng dụng web `/app/`, gói extension Chrome, API backend và các API AI mà app cần. API kích hoạt model không được công khai. OTP và đăng nhập demo bị tắt bằng `ENABLE_DEMO_AUTH=false`; đăng ký/đăng nhập email + mật khẩu hoạt động. Đây là bản dùng thử cho nhóm bạn, có dữ liệu mẫu, chưa xác minh quyền sở hữu email. Các engine M1/M2/M3 hiện dùng bộ luật fallback. Bot chat và tóm tắt bình luận đã cấu hình Gemini trong `.env`, model `gemini-3.1-flash-lite`.

Domain cố định đang dùng: `https://app.thangtechno.id.vn`. Web: `/app/`. Hướng dẫn extension: `/app/#extension`. Gói tải: `/download/FriendWithPTIT-Chrome.zip`. Nguồn extension ở `chrome-extension/`, nguồn giao diện web ở `web/`. Chạy `node scripts/build-chrome-extension.cjs` để đóng gói lại extension. Khi sửa web tĩnh, gateway đọc file mới ngay, không cần build lại APK.

## Bật, tắt, sao lưu

Chạy PowerShell tại thư mục repo:

```powershell
.\scripts\start-local-deploy.ps1 -Rebuild
.\scripts\backup-local-deploy.ps1
.\scripts\stop-local-deploy.ps1
```

Giữ máy có Internet và không sleep khi sử dụng. Đọc URL hiện tại trong `.local-deploy/public-url.txt`. APK được phục vụ tại `/download/FriendWithPTIT-latest.apk` và lưu ở `.local-deploy/FriendWithPTIT-latest.apk`. Bản debug được ký bằng debug keystore trên máy; giữ keystore để cập nhật app mà không phải gỡ cài đặt. Sao lưu cả database, uploads và cấu hình, không chỉ APK. Bản sao lưu có thông tin riêng tư, không công khai.

Quick Tunnel tạo URL mới sau mỗi lần tạo tunnel. Khi đổi URL, APK phải build lại và bạn bè cần cài bản mới. Script tự build khi URL thay đổi. Dữ liệu tài khoản vẫn ở database trên máy.

## Gắn domain cố định

1. Thêm domain vào Cloudflare, đổi nameserver tại nơi mua domain và chờ domain Active.
2. Vào Cloudflare Dashboard → Networking → Tunnels (hoặc Zero Trust → Networks → Connectors), tạo Cloudflared tunnel.
3. Chọn Windows; chạy lệnh cài connector mà dashboard cấp trên máy này. Lệnh có token bí mật: không gửi vào chat hay commit. Có thể cần PowerShell Administrator để cài service.
4. Thêm published application route: hostname `app.tenmien.vn`, service HTTP `localhost:8080`. Cloudflare tạo DNS trỏ về tunnel.
5. Khi tunnel Healthy, chạy:

```powershell
.\scripts\start-local-deploy.ps1 -PublicUrl https://app.tenmien.vn -Rebuild
```

Script lưu domain cho các lần khởi động tiếp theo. Tunnel cố định cần connector/service riêng đang chạy. Không đặt trang đăng nhập Cloudflare Access trước API nếu chưa tích hợp Access vào Android; app hiện dùng JWT của backend.

Hướng dẫn chính thức: https://developers.cloudflare.com/tunnel/get-started/

## Kiểm tra

`/healthz`: NestJS + database. `/ai/healthz`: AI serving. Đăng ký tài khoản riêng trong app; không chia sẻ tài khoản demo. Log từng tiến trình nằm trong `.local-deploy/*.log`.
