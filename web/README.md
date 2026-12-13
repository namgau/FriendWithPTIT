# FwP Web

Ứng dụng trình duyệt, phục vụ tại `/app/` qua `scripts/deploy-gateway.cjs`. Không cần build frontend hoặc dịch vụ riêng; JavaScript module và CSS tĩnh, API cùng origin. Extension Chrome mở chính bản này trong cửa sổ riêng.

Các luồng: đăng ký/đăng nhập; chỉnh hồ sơ và tải ảnh; khám phá, like/pass/super-like; incoming likes, match; chat có phân trang, polling 8 giây, UUID chống trùng khi thử lại; đồng ý/rút mở danh tính; báo cáo, chặn, unmatch; Campus với bài viết, ảnh, like, bookmark, bình luận và tóm tắt AI khi server có cấu hình model; thông báo; câu hỏi hợp gu.

Session lưu trong localStorage trên origin FwP; đăng xuất xóa token và outbox của cửa sổ. Thay đổi phiên ở cửa sổ khác làm tải lại trang. API không được cache. Outbox chờ gửi lưu trong sessionStorage, phân biệt user/match, không tự gửi lại khi tải trang. Mọi nội dung người dùng được escape; URL ảnh chỉ chấp nhận HTTPS. CSP giới hạn script ở cùng origin.

Ảnh Khám phá/incoming likes mờ 0.45, chi tiết hồ sơ mờ 0.86 như Android. Ảnh ở Match/Chat mờ `0.95 - 0.80 * min(effectiveMessageCount / 30, 1)`; chỉ hiện rõ khi server trả `revealEligible=true` và không còn trạng thái ẩn danh. Không dùng điểm hợp gu hay số tin đang tải trong trình duyệt để tự cấp quyền mở ảnh. Chat hiển thị tiến độ mỗi người và nút đồng ý/rút đồng ý cho cả match thường; rút đồng ý làm mờ ngay và loại phản hồi poll cũ. Bộ kiểm thử dùng chung `tests/fixtures/m2_blur_cases.json`. Đây là hiệu ứng giao diện giống Android; URL ảnh hồ sơ thường vẫn do API hiện tại cung cấp. Hồ sơ của chính mình và ảnh bài Campus không bị áp dụng cơ chế mờ.

Hồ sơ đã mở ảnh theo match sẽ dùng cùng trạng thái rõ ở preview/chi tiết, thay vì áp lại mức mờ mặc định. Khi mở rõ, lớp CSS gây mờ được gỡ và filter/transform là `none`; toàn bộ ảnh trong album được xem bằng thumbnail. Sau khi gửi tin, client đọc lại match để cập nhật tiến độ ngay. Poll sẽ cập nhật cả album đang mở khi đối phương rút đồng ý.

Đây là bản giao diện web mới; không chạy APK trong Chrome. Không bao gồm các tính năng chỉ có trong demo Android như Nearby/Double Date, Room offline, AI nhắc draft chat. Chat chưa có push notification khi đóng cửa sổ và chỉ tải tin mới khi cửa sổ đang hiển thị. Quyền riêng tư/danh tính và quyền đọc chat do backend quyết định.

`node scripts/build-chrome-extension.cjs` tạo icon và gói extension; cần dependencies trong `backend/node_modules`. Hướng dẫn cài tại `/app/#extension`.
