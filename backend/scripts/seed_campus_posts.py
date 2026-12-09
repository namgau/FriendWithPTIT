"""Đăng ~10 bài mẫu lên Sân trường (Campus) qua API thật, bằng các tài khoản seed.

Chạy (backend đang chạy ở localhost:3000):  python backend/scripts/seed_campus_posts.py [base_url]
Bỏ qua bài / bình luận đã có cùng nội dung, nên chạy lại không bị trùng. Ảnh lấy từ picsum.photos.
Một số bài có sẵn nhiều bình luận để thử phần "Tóm tắt ý kiến" (cần ≥ 5 bình luận).
"""
import base64
import json
import sys
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
PASSWORD = "Fwp@123456"

# (tài khoản seed, cộng đồng, chuyên mục, nội dung, seed ảnh hoặc None)
POSTS = [
    ("p01", "code", "GENERAL", "Ai còn thức chạy code đồ án không? Mình vừa sửa xong cái bug từ chiều, giờ mới dám đi ngủ 😴", None),
    ("p03", "photo", "GENERAL", "Hoàng hôn ở Hà Đông chiều nay, chụp vội bằng điện thoại thôi mà đẹp quá", "sunset-hadong"),
    ("p05", "study", "STUDY", "Nhóm mình ôn Xác suất thống kê sáng thứ 7, 8h ở thư viện tầng 3. Ai muốn vào học cùng cứ nhắn nhé!", None),
    ("p06", "game", "GENERAL", "Tìm 2 đồng đội leo rank tối nay, chơi vui là chính, không toxic 🙏", None),
    ("p07", "cats", "CONFESSION", "Bé mèo hay ngồi trước cổng KTX mấy hôm nay không thấy đâu, ai gặp thì báo mình với 🥺", "cat-dorm"),
    ("p09", "food", "QUESTION", "Quán bún chả gần cổng sau vừa ngon vừa rẻ. Ai biết quán nào ngon hơn chỉ mình với!", "bun-cha"),
    ("p10", "sport", "EVENT", "Chủ nhật này đá giao hữu CNTT vs Viễn thông lúc 7h sáng ở sân trường, đang thiếu 1 thủ môn!", None),
    ("p12", "music", "EVENT", "Tối thứ 6 có buổi acoustic nhỏ ở sảnh A2, ai rảnh qua nghe nhé 🎸", "acoustic-a2"),
    ("p14", None, "MARKET", "Pass lại giáo trình Giải tích 1 và 2, còn mới 90%, giá sinh viên 🫡", "textbooks"),
    ("p16", "code", "QUESTION", "Có ai làm đồ án dùng PhoBERT chưa? Train trên CPU mất bao lâu vậy mọi người 😭", None),
    ("p18", "food", "GENERAL", "Nấu lẩu cho cả phòng tối nay, ai cần công thức nước dùng thì mình gửi", "hotpot-room"),
    ("demo", None, "CONFESSION", "Cần tìm đội uống bia tối nay 🍺", None),
]

# bài (theo nội dung) → bình luận (tài khoản seed, nội dung) ; đủ nhiều ý trái chiều để tóm tắt có nghĩa
COMMENTS = {
    "Có ai làm đồ án dùng PhoBERT chưa? Train trên CPU mất bao lâu vậy mọi người 😭": [
        ("p02", "Train CPU thì cả ngày trời luôn, mình chuyển sang Colab GPU miễn phí chạy 2 epoch mất tầm 20 phút"),
        ("p04", "Kaggle cho 30 tiếng GPU mỗi tuần, ổn hơn Colab vì ít bị ngắt"),
        ("p05", "Nếu dữ liệu ít thì thử TF-IDF + Logistic Regression trước, nhiều khi kém PhoBERT không bao nhiêu mà chạy vài giây"),
        ("p08", "Nhớ tách từ bằng underthesea hoặc VnCoreNLP trước khi đưa vào PhoBERT, không là điểm tụt"),
        ("p11", "Mình train CPU 1 epoch hết 6 tiếng, không khuyến khích 😂"),
        ("p13", "Giảm max_length xuống 128 với batch nhỏ là CPU đỡ hơn nhiều, nhưng vẫn chậm"),
        ("p15", "Đồng ý dùng GPU free, đừng cố CPU, đồ án còn nhiều việc khác"),
        ("p17", "Có thể dùng bản phobert-base thay vì large, nhẹ hơn hẳn"),
    ],
    "Cần tìm đội uống bia tối nay 🍺": [
        ("p02", "Ở đâu đấy bạn, mình tham gia 🙋"),
        ("p06", "Mai thi rồi, hẹn cuối tuần nhé"),
        ("p09", "Quán bia hơi ngay cổng sau rẻ mà vui lắm"),
        ("p12", "Nhớ có người không uống để chở về nha mọi người"),
        ("p19", "Tối nay mình bận, lần sau rủ nữa nhé"),
    ],
}


def all_posts(token):
    """Mọi bài trên feed (đi hết các trang), để kiểm tra trùng chính xác."""
    items, cursor = [], None
    while True:
        page = call("GET", "/campus/posts?tab=for-you&limit=30" + (f"&cursor={cursor}" if cursor else ""), token=token)
        items += page["items"]
        cursor = page.get("nextCursor")
        if not page.get("hasMore") or not cursor:
            return items


def login(key):
    email = "demo@ptit.edu.vn" if key == "demo" else f"{key}@demo.fwp.local"
    return call("POST", "/auth/login", {"email": email, "password": PASSWORD})["accessToken"]


def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method,
                                 data=json.dumps(body).encode("utf-8") if body is not None else None,
                                 headers={"Content-Type": "application/json; charset=utf-8",
                                          **({"Authorization": f"Bearer {token}"} if token else {})})
    with urllib.request.urlopen(req, timeout=60) as res:
        raw = res.read()
        return json.loads(raw) if raw else None


def image(seed):
    with urllib.request.urlopen(f"https://picsum.photos/seed/fwp-campus-{seed}/800/600", timeout=60) as res:
        return {"dataUrl": "data:image/jpeg;base64," + base64.b64encode(res.read()).decode("ascii"), "width": 800, "height": 600}


def main():
    first = login("p01")
    existing = {p["content"] for p in all_posts(first)}
    for key, community, category, content, img in POSTS:
        if content in existing:
            print("bỏ qua (đã có):", content[:40])
            continue
        token = login(key)
        if community:
            call("POST", f"/campus/communities/{community}/join", token=token)
        body = {"content": content, "category": category, "anonymousMode": "FULLY_ANONYMOUS"}
        if community:
            body["community"] = community
        if img:
            body["images"] = [image(img)]
        call("POST", "/campus/posts", body, token=token)
        print("đã đăng:", content[:40])

    by_content = {p["content"]: p["id"] for p in all_posts(first)}
    for content, comments in COMMENTS.items():
        post_id = by_content.get(content)
        if not post_id:
            continue
        have = {c["content"] for c in call("GET", f"/campus/posts/{post_id}/comments?limit=30", token=first)["items"]}
        for key, text in comments:
            if text not in have:
                call("POST", f"/campus/posts/{post_id}/comments", {"content": text}, token=login(key))
        print(f"bình luận: {content[:40]} ({len(comments)})")


if __name__ == "__main__":
    main()
