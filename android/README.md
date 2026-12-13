# FwP Android

## Bản 1.0.1-demo (versionCode 2)

- Ảnh match/chat rõ dần theo `effectiveMessageCount` từ server; đủ ít nhất 15 tin mỗi người và cả hai đồng ý mới mở rõ hoàn toàn. Điểm hợp gu không mở ảnh.
- Bấm ảnh đại diện trong chat để mở album lớn và chuyển qua toàn bộ ảnh; khi mở rõ, album dùng ảnh gốc, không lớp blur hay nền tối. Album theo dõi trạng thái match hiện tại nên rút đồng ý sẽ làm mờ lại.
- Chi tiết hồ sơ lấy match có sẵn để đồng bộ độ mờ cho cả ảnh đầu và các ảnh tiếp theo, không dùng mức mờ mặc định cho hồ sơ đã mở ảnh.
- Android 8–11 dùng blur bitmap; Android 12 trở lên dùng Compose blur. Bản mở rõ không dùng transformation ảnh mờ.
- Link tải cố định: https://app.thangtechno.id.vn/download/FriendWithPTIT-latest.apk. Có thể cài đè bản cũ vì giữ applicationId và khóa ký.

Ứng dụng Android gốc (Kotlin + Jetpack Compose) của FriendWithPTIT: hẹn hò, kết bạn
và học nhóm giữa sinh viên các trường, giao diện tiếng Việt, nhận diện PTIT đỏ – vàng.

## Yêu cầu

- JDK 21 (`JAVA_HOME` trỏ tới JDK 21)
- Android SDK 37 tại `android/local.properties` (`sdk.dir=...`)
- Gradle Wrapper đã được tạo trong repo (`gradlew.bat`, `gradle/wrapper/gradle-wrapper.jar`)

## Build

```powershell
cd android
$env:JAVA_HOME='C:\Program Files\Java\jdk-21'
.\gradlew.bat :app:assembleDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`

Các biến cấu hình không bắt buộc (truyền bằng `-P`):

```powershell
.\gradlew.bat :app:assembleDebug `
  -PFWP_AI_BASE_URL=http://10.0.2.2:8000/ `
  -PFWP_BACKEND_BASE_URL=http://10.0.2.2:3000/ `
  -PMAPS_API_KEY=your-google-maps-key
```

Khi `FWP_AI_BASE_URL` trống, app dùng các engine quy tắc cục bộ và hiển thị nhãn
`"Quy tắc FwP (fallback)"`. Khi cấu hình FastAPI, app gọi M1/M2/M3 và hiển thị
`"AI Service · fallback"` hoặc `"AI Service (M1/M2/M3)"` khi serving trả
`model_source = "trained_model"`.

## Chạy demo

- Đăng ký hoặc đăng nhập bằng email và mật khẩu qua backend. Tài khoản này cũng
  được dùng cho Campus Feed; không tự đăng nhập qua OTP demo.
- Trong bản debug có thể chọn **demo trên thiết bị**. Demo local không có phiên
  backend và không truy cập Campus; hồ sơ và lịch sử Room hiện có được giữ lại.
- Dữ liệu demo: 20 hồ sơ, 3 cuộc trò chuyện, thông báo và match có sẵn.
- Chat demo tự trả lời sau vài giây; nút gợi ý mở đầu và phân tích M2/M3 hoạt động offline.
- Mở **Khám phá → Bản đồ** để xem hồ sơ quanh bạn. Khi có `MAPS_API_KEY`, app dùng
  Google Maps; nếu không có key, app hiển thị bản đồ radar mô phỏng và danh sách
  khoảng cách, không crash.
- **Campus Feed** là tab riêng, dùng backend NestJS thật: đăng bài ẩn danh, ảnh,
  like, bookmark, bình luận, báo cáo và Swipe tác giả `DISCOVERABLE`. Cần chạy
  backend và build với `-PFWP_BACKEND_BASE_URL=http://10.0.2.2:3000/`; nếu thiếu
  cấu hình, tab hiển thị hướng dẫn thay vì dữ liệu giả.
- Session backend được mã hóa bằng Android Keystore; khi server trả 401, cần đăng
  nhập lại. Bản release yêu cầu URL backend HTTPS.
- Backend hiện vẫn cung cấp `/auth/demo` và `/auth/otp/verify` demo có thể cấp
  token không an toàn. Không triển khai backend này cho production trước khi
  vô hiệu hóa hoặc thay các endpoint demo bằng xác thực thực sự; Android không
  gọi chúng trong luồng đăng nhập mới. Backend cũng chưa có thu hồi JWT khi logout.
- Hồ sơ server hiển thị từ `/auth/me`; bản Room demo không được tự động đồng bộ
  hay ghi đè. Ảnh hồ sơ từ thiết bị chỉ dành cho demo, backend chưa hỗ trợ upload.
- Trong phiên backend, **Hôm nay/Khám phá** dùng Discover/Swipe server; **Match**
  hiển thị kết nối và incoming likes được phép công khai; **Chat** dùng danh sách
  match server. Hồ sơ, lịch sử, badge và thành tích Room không đại diện tài khoản.
- Deck backend giữ thứ tự server và hiển thị lý do công khai server trả về (số
  sở thích chung, cùng chế độ); server cũ không trả lý do thì hiện nhãn chung.
  Không suy luận GPA/khoảng cách riêng tư từ lý do. Demo dùng thứ tự M1 nếu làm mới
  thành công, tự trở về luật local khi hồ sơ, bộ lọc hoặc deck thay đổi.
- Route hồ sơ/chat chọn riêng theo phiên và định dạng ID; Nearby/Double Date vẫn
  chỉ có trong demo. `authorToken` và `anon:<matchId>` không tra cứu Room hay gửi
  đến endpoint profile/swipe thông thường. Handle `anon:<matchId>` chỉ dùng block.
- Campus match được resolve qua `GET /matches/:id` trước khi mở chat thật. Chưa
  mutual match chỉ thông báo đã gửi lượt thích. Thông báo backend có thể mở chat.
- Repository ngừng quan sát dữ liệu demo và từ chối thao tác social Room ngoài
  phiên demo local. Đổi phiên/đăng xuất không xóa Room; trở lại demo dùng lịch sử
  đã lưu. State Campus và hồ sơ được phân biệt theo tài khoản và thế hệ phiên.

## Social/Match/Chat backend — Phase 3B-III.B

- Dùng backend có migration `1762600000000-SocialChatContracts` của III.A. Mọi
  request Social được ràng buộc tài khoản/thế hệ phiên qua `BackendSessionManager`;
  ViewModel cũ không được mượn session mới. Đăng xuất/đổi tài khoản loại state cũ.
- Match ẩn danh chỉ hiển thị placeholder; consent, eligibility, compatibility và
  trạng thái match lấy từ server, không dùng engine AI/demo để mở danh tính.
- Chat gửi TEXT: tạo UUID `clientMessageId` một lần, giữ nguyên request khi retry.
  409 là conflict, không tự tạo UUID/gửi lại; server ID và UUID được đối soát để
  loại bubble pending trùng. Các lỗi 4xx không retry được hiển thị là từ chối.
- Lịch sử giữ nguyên thứ tự trang server, prepend trang cũ, deduplicate server ID;
  `nextBefore` là chuỗi opaque, Retrofit URL-encode, không chuyển thành Date.
  Refresh disjoint sẽ thay phần lịch sử đang tải và dùng cursor mới để tránh gap.
- Refresh thủ công và poll 8 giây khi Chat ở lifecycle STARTED, không WebSocket.
  Outbox chỉ giữ trong ViewModel: chưa bền qua process death. Tin đã được server
  nhận vẫn có trong lịch sử; trạng thái gửi chưa chắc chắn không tự resend.
- Tái sử dụng swipe card, match row, bubble và composer của demo; backend ẩn nút
  ảnh/trợ lý vì chưa có profile/chat upload contract. Không gửi URI local lên server.
- Chưa có unread-message/read-receipt API nên không tạo badge chat giả. Thông báo
  backend có unread riêng, refresh/đánh dấu đọc trong màn Thông báo. Khám phá dạng
  lưới/map và Double Date backend chưa tích hợp; tab Khám phá dùng deck server.
- Report endpoint hiện gắn match: báo cáo từ Chat; hồ sơ chưa match hỗ trợ block.

Kiểm thử III.B nằm trong `BackendSocialTest` và `BackendChatStateTest`, gồm DTO,
Retrofit cursor/retry, mutual match, anonymous/reveal/block/report/unmatch, notification,
Campus route, logout/đổi tài khoản và reconcile/order/dedup. Các test dùng fake API
hoặc interceptor trong process; chưa thay thế kiểm thử HTTP Android–NestJS thật,
Compose navigation, lifecycle/poll và trải nghiệm trên thiết bị.

## Nhắc an toàn theo cuộc chat — C-app2

- Cả chat demo và backend kiểm tra draft qua `/safety/score` khi có AI Service;
  khi không có kết quả server thì dùng bộ từ khóa offline. Chỉ người gửi thấy hộp
  nhắc và luôn có thể chọn **Vẫn gửi** hoặc **Sửa lại**.
- Chọn **Vẫn gửi** lần thứ ba tự tắt nhắc riêng cuộc chat; các tin sau bỏ qua
  kiểm tra safety. Đóng hộp thoại/Sửa lại không tăng đếm; retry tin backend đã
  duyệt không tạo xác nhận hoặc UUID mới.
- Menu **⋮ → Bật lại nhắc an toàn cuộc chat** đặt đếm về 0. Menu cũng cho tắt
  thủ công; thao tác chỉ ảnh hưởng lời nhắc Head B của cuộc chat đó.
- Preferences DataStore lưu bộ đếm 0–3, phân biệt demo/backend, tài khoản backend
  và `matchId`, tồn tại sau mở lại app/đăng nhập lại cùng tài khoản. Demo dùng một
  kho hội thoại local chung hiện có. Không đồng bộ sang thiết bị khác; không lưu
  draft/lịch sử trong kho tùy chọn hay gửi bộ đếm lên server.
- Khi đang chờ kết quả safety, tránh gửi lặp; kết quả của phiên đã hết hiệu lực
  không được gửi. Lỗi đọc tùy chọn trả draft về ô nhập; lỗi lưu xác nhận giữ draft
  trong hộp thoại để sửa lại/thử lại.
- Hướng dẫn kiểm thử và giới hạn: `../docs/C_APP2_C7_VERIFICATION.md`.

## Kiểm thử hồi quy Phase 3B-II

```powershell
.\gradlew.bat :app:compileDebugKotlin :app:testDebugUnitTest :app:assembleDebug --no-daemon --console=plain
```

- 34 unit test: session/profile (16), cách ly luồng/route/badge/định danh (6),
  state thống kê/thành tích hồ sơ (3), Campus contract (7), Settings policy (2).
- Có kiểm tra demo → backend, hai tài khoản backend, logout/login, kết quả request
  tài khoản cũ và trở lại demo mà lịch sử nguồn vẫn còn nguyên.
- Đây là test JVM với nguồn dữ liệu/API giả; chưa phải kiểm thử Room SQLite,
  Compose/back stack, Android Keystore hoặc HTTP end-to-end trên thiết bị thật.

## Kiến trúc

```
app/src/main/java/vn/ptit/fwp/
  core/model        Domain models, filters, catalog trường/khoa
  core/data         Room entities/DAO, repository, DemoSeed, SettingsStore,
                    CampusRepository (NestJS Campus Feed)
  core/data/remote  CampusApi/Retrofit + auth/profile sync
  core/ai           RankingEngine (M1), CompatibilityEngine (M2), HealthEngine (M3),
                    ConversationAssistant, RemoteAiClient (FastAPI)
  core/design       Theme PTIT, components, avatar, compatibility orb, celebration
  feature/*         Splash, onboarding, auth, setup, discover, explore, nearby,
                    detail, matches, chats, chat, profile, settings,
                    notifications, double date, campus
  navigation        Routes + NavHost
```

## Lưu ý

- `local.properties` không commit.
- Ảnh chọn từ thiết bị lưu URI cục bộ; dữ liệu demo và lịch sử chat lưu trong Room.
- App chưa được chạy trên thiết bị/emulator trong môi trường hiện tại; `:app:assembleDebug`
  đã build thành công.
