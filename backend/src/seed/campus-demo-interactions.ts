import { EntityManager } from 'typeorm';
import { Profile } from '../database/entities';
import { expandedSeedId, expandedTopics, legacyExpandedTopicTexts, previousCodeTopicTexts } from './expanded-seed';

const VERSION = 'campus-demo-interactions-v1';
const replies = [
  ['Mình thấy điểm mấu chốt là phân biệt cấu trúc dữ liệu đang dùng lưu cái gì trong bộ nhớ: HashMap tra cứu trung bình O(1) là nhờ phân tán key vào bucket, còn mảng chưa sắp xếp phải quét tuyến tính O(n).', 'Cách kiểm chứng nhanh là thử với dữ liệu biên: mảng rỗng, một phần tử, hoặc dữ liệu đã sắp xếp gần hết. Nhiều thuật toán đúng trên dữ liệu thường nhưng rớt ở biên do sai điều kiện dừng hoặc tràn ngăn xếp đệ quy.', 'Mình hay viết lại bất biến trước khi code, ví dụ đoạn cần tìm luôn nằm trong [lo, hi], rồi mỗi vòng lặp phải thu hẹp khoảng đó thật. Thiếu bất biến rõ ràng là dễ lặp vô hạn hoặc bỏ sót trường hợp.', 'Về đánh giá thuật toán, đừng chỉ nhìn trường hợp đẹp nhất: cần hỏi trường hợp xấu nhất, bộ nhớ phụ và chi phí hằng số. Cùng O(n log n) nhưng tốn O(n) bộ nhớ phụ hay sắp xếp tại chỗ sẽ khác nhau nhiều khi dữ liệu lớn.'],
  ['Mình thường xem lại đề cũ trước để biết phần nào cần ôn kỹ.', 'Mình chia nội dung theo từng ngày và dành thời gian làm bài tập.', 'Học nhóm rồi giải thích lại cho nhau cũng khá hiệu quả đó.', 'Mình làm một tờ tổng hợp công thức rồi luyện từng dạng bài.'],
  ['Mình hay nghe nhạc không lời để dễ tập trung hơn.', 'Playlist acoustic nhẹ nhàng cũng hợp lúc làm bài lắm.', 'Mình thường bật indie Việt nhỏ nhỏ khi cần thư giãn.', 'Nhạc phim piano là lựa chọn quen thuộc của mình.'],
  ['Nghe dễ thương quá, mong lần sau bạn lại gặp bé!', 'Mèo quanh trường thân thiện thật, nhớ cho bé không gian nhé.', 'Đọc xong tự nhiên muốn gặp bé mèo ấy quá.', 'Hy vọng bé luôn khỏe và có người chăm sóc.'],
  ['Mình thích bánh mì nóng, nhanh mà vẫn đủ no.', 'Sữa chua với hoa quả cũng là món nhẹ dễ ăn đó.', 'Mình hay ghé mua xôi trước khi vào lớp.', 'Bạn thử hỏi thêm các bạn trong lớp xem có quán nào hợp nhé.'],
  ['Mình thích chạy bộ nhẹ vào buổi sáng cuối tuần.', 'Đá cầu hoặc cầu lông theo nhóm cũng vui lắm.', 'Mọi người nhớ khởi động trước khi tập nhé!', 'Mình cũng muốn tham gia nếu sắp xếp được thời gian.'],
  ['Nhóm mình hay chơi Codenames, luật dễ làm quen.', 'Uno là lựa chọn nhanh gọn khi có đông người.', 'Mình thích Ma Sói vì có thể chơi cùng nhóm lớn.', 'Board game hợp tác cũng vui, mọi người cùng tìm cách giải đố.'],
  ['Mình hay chọn ánh sáng cuối chiều để ảnh dịu hơn.', 'Bạn thử tránh nắng gắt trực tiếp và giữ đường chân trời thẳng nhé.', 'Chụp ngược sáng có thể đẹp, nhưng nhớ chỉnh phơi sáng cho khuôn mặt.', 'Mình thường chụp vài góc khác nhau rồi chọn ảnh sau.'],
] as const;

/** One-time additive demo activity, limited to our known, unedited seeded posts. */
export async function seedCampusDemoInteractions(manager: EntityManager, profiles: Map<string, Profile>) {
  return manager.transaction(async (tx) => {
    await tx.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (seed_key varchar(100) PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now())`);
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [VERSION]);
    if ((await tx.query(`SELECT 1 FROM demo_seed_runs WHERE seed_key=$1`, [VERSION])).length) return { posts: 0, likes: 0, comments: 0 };
    if (profiles.size !== 110) throw new Error('Demo interactions require all 110 demo profiles');
    const list = [...profiles.values()];
    let posts = 0, likes = 0, comments = 0;
    for (let i = 0; i < 80; i++) {
      const postId = expandedSeedId(`post:${i}`);
      const [post] = await tx.query(`SELECT p.id,p.content,p.community,p.created_at,a.user_id FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id JOIN users u ON u.id=a.user_id WHERE p.id=$1 AND u.id=$2 AND u.is_demo=true AND p.status='ACTIVE' FOR UPDATE OF p`, [postId, list[i].userId]);
      if (!post) continue;
      const [community, , expected] = expandedTopics[i % expandedTopics.length];
      const acceptedCodeText = community === 'code' && [expected, previousCodeTopicTexts[Math.floor(i / 8)], legacyExpandedTopicTexts[community]].includes(post.content);
      if (post.community !== community || (!acceptedCodeText && post.content !== expected && post.content !== `${expected} (Chủ đề demo ${i + 1})`)) continue;
      posts++;
      const count = 12 + i % 9;
      for (let j = 0; j < count; j++) {
        const person = list[(i + j + 2) % list.length];
        const inserted = await tx.query(`INSERT INTO campus_post_likes (id,post_id,user_id,created_at) VALUES ($1,$2,$3,LEAST(CURRENT_TIMESTAMP::timestamp, $4::timestamp + ($5 * interval '1 minute'))) ON CONFLICT DO NOTHING RETURNING id`,
          [expandedSeedId(`interaction-like:${i}:${j}`), postId, person.userId, post.created_at, (j + 1) * 3]);
        likes += inserted.length;
        if (j >= 4 + i % 4) continue;
        await tx.query(`INSERT INTO campus_authors (id,user_id,alias,avatar_seed) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO NOTHING`,
          [expandedSeedId(`interaction-author:${(i + j + 2) % list.length}`), person.userId, `Sinh viên #${1000 + ((i * 173 + j * 109) % 9000)}`, 1 + ((i * 7 + j * 11) % 20)]);
        const [author] = await tx.query(`SELECT id FROM campus_authors WHERE user_id=$1`, [person.userId]);
        const n = 1000 + ((i * 131 + j * 79 + 31) % 9000);
        const comment = await tx.query(`INSERT INTO campus_post_comments (id,post_id,author_id,author_user_id,author_alias,author_avatar_seed,content,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,LEAST(CURRENT_TIMESTAMP::timestamp, $8::timestamp + ($9 * interval '1 minute'))) ON CONFLICT DO NOTHING RETURNING id`,
          [expandedSeedId(`interaction-comment:${i}:${j}`), postId, author.id, person.userId, `Bạn cùng trường #${n}`, 1 + ((i * 7 + j * 11) % 20), replies[i % replies.length][(j + Math.floor(i / 8)) % 4], post.created_at, (j + 2) * 11]);
        comments += comment.length;
      }
      // Reconcile against real rows while holding the post lock; preserve other users' activity.
      await tx.query(`UPDATE campus_posts SET like_count=(SELECT count(*) FROM campus_post_likes WHERE post_id=$1),comment_count=(SELECT count(*) FROM campus_post_comments WHERE post_id=$1 AND status='ACTIVE') WHERE id=$1`, [postId]);
    }
    await tx.query(`INSERT INTO demo_seed_runs (seed_key) VALUES ($1)`, [VERSION]);
    return { posts, likes, comments };
  });
}
