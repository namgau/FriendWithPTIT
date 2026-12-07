import { createHash } from 'node:crypto';
import { EntityManager } from 'typeorm';
import { Profile, User } from '../database/entities';

// Stable identities and one completion marker keep restarts from duplicating or
// resurrecting demo activity that somebody subsequently deleted.
const VERSION = 'expanded-demo-v1';
function id(key: string): string {
  const bytes = createHash('sha256').update(`${VERSION}:${key}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = bytes.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const surnames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Đỗ', 'Vũ', 'Bùi', 'Phan', 'Đặng'];
const firstNames = ['An Nhiên', 'Minh Châu', 'Bảo Ngọc', 'Khánh Linh', 'Phương Anh', 'Thùy Dương', 'Hải Yến', 'Ngọc Hà', 'Thanh Hương', 'Quỳnh Chi', 'Hồng Nhung', 'Anh Thư', 'Gia Bảo', 'Minh Quân', 'Tuấn Anh', 'Đình Phúc', 'Hải Đăng', 'Thành Đạt', 'Hoàng Phúc', 'Quang Minh', 'Nhật Nam', 'Trọng Nhân'];
const faculties = [
  ['Công nghệ Thông tin', 'Kỹ thuật Phần mềm'], ['An toàn Thông tin', 'An toàn Thông tin'],
  ['Đa phương tiện', 'Truyền thông Đa phương tiện'], ['Viễn thông', 'Kỹ thuật Viễn thông'],
  ['Kinh tế', 'Marketing'],
];
const interests = [
  ['Lập trình', 'Cà phê', 'Âm nhạc', 'Sách'], ['Chụp ảnh', 'Du lịch', 'Mèo', 'Xem phim'],
  ['Bóng đá', 'Game', 'Âm nhạc', 'Công nghệ'], ['Yoga', 'Nấu ăn', 'Sách', 'Trà sữa'],
  ['Thiết kế', 'Indie', 'Board game', 'Cà phê'],
];

/** Additional fictitious profiles, with permanent keys and reproducible data. */
export function expandedProfiles() {
  return Array.from({ length: 110 }, (_, i) => {
    const nickname = firstNames[i % firstNames.length];
    const [faculty, major] = faculties[i % faculties.length];
    return {
      key: `x${String(i + 1).padStart(3, '0')}`,
      nickname,
      fullName: `${surnames[Math.floor(i / firstNames.length) * 2 + i % 2]} ${nickname}`,
      age: 19 + i % 5,
      gender: (i % firstNames.length < 12 ? 'FEMALE' : 'MALE') as 'FEMALE' | 'MALE',
      faculty, major, year: String(2022 + i % 4), gpa: 2.6 + (i % 14) / 10,
      bio: `Nhân vật demo yêu thích ${interests[i % interests.length].slice(0, 2).join(' và ')}. Rất vui được làm quen!`,
      interests: interests[i % interests.length], seed: 100 + i,
      mode: (['DATING', 'FRIENDS', 'STUDY'] as const)[i % 3],
    };
  });
}

const chats = [
  ['Chào cậu, mình thấy chúng ta có vài sở thích chung!', 'Chào cậu! Cậu thích hoạt động nào nhất?',
    'Mình thường nghe nhạc hoặc đi cà phê sau giờ học.', 'Nghe thú vị đấy, mình cũng thích khám phá quán mới.',
    'Cậu có đang học môn nào hay không?', 'Mình đang làm một dự án nhóm, hơi bận nhưng vui.',
    'Chúc nhóm cậu làm thật tốt nhé!', 'Cảm ơn cậu, hôm nào kể thêm cho mình nghe nhé!'],
  ['Chào cậu, cuối tuần cậu thường làm gì?', 'Mình hay đọc sách và đi dạo. Còn cậu?',
    'Mình thích xem phim với bạn bè.', 'Cậu có bộ phim nào muốn giới thiệu không?',
    'Mình thích phim nhẹ nhàng, có nhiều cảnh đẹp.', 'Mình sẽ thử tìm xem, cảm ơn cậu!',
    'Khi nào xem xong kể mình nghe nhé.', 'Nhất định rồi, chúc cậu một ngày vui!'],
  ['Chào cậu, mình đang tìm bạn cùng học.', 'Chào cậu! Cậu đang quan tâm chủ đề gì?',
    'Mình muốn tìm hiểu thêm về công nghệ.', 'Hay đấy, mình cũng đang học thêm ngoài giờ.',
    'Cuối tuần chúng ta có thể trao đổi tài liệu.', 'Được nhé, mỗi người chuẩn bị một ít ý tưởng.',
    'Tuyệt, hẹn nói chuyện tiếp nhé!', 'Ừ, chúc cậu học tốt!'],
];
const topics = [
  ['code', 'GENERAL', 'Mọi người có mẹo nào chia nhỏ công việc khi làm đồ án nhóm không?'],
  ['study', 'STUDY', 'Mình đang tìm cách ôn tập hiệu quả trước kỳ thi. Các bạn thường bắt đầu từ đâu?'],
  ['music', 'GENERAL', 'Dạo này mọi người nghe album nào khi học bài?'],
  ['cats', 'GENERAL', 'Hôm nay gặp một chú mèo rất thân thiện trên đường tới lớp.'],
  ['food', 'QUESTION', 'Các bạn có gợi ý món ăn nhẹ quanh trường không?'],
  ['sport', 'EVENT', 'Cuối tuần có ai muốn rủ bạn bè cùng vận động không?'],
  ['game', 'GENERAL', 'Mọi người thích board game nào để chơi cùng nhóm bạn?'],
  ['photo', 'QUESTION', 'Chụp ảnh ngoài trời buổi chiều cần lưu ý điều gì nhỉ?'],
] as const;
const comments = ['Cảm ơn bạn đã chia sẻ, mình cũng đang quan tâm!', 'Ý tưởng hay đó, mình sẽ thử tìm hiểu thêm.'];

/** Adds a coherent demo dataset once, transactionally; never mutates existing conversations. */
export async function seedExpandedActivity(manager: EntityManager, demo: User, profiles: Map<string, Profile>) {
  await manager.transaction(async (tx) => {
    await tx.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (seed_key varchar(100) PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now())`);
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [VERSION]);
    if ((await tx.query(`SELECT 1 FROM demo_seed_runs WHERE seed_key = $1`, [VERSION])).length) return;
    if (profiles.size !== 110) throw new Error('Expanded seed incomplete; activity was not created');
    const list = [...profiles.values()];
    for (let i = 0; i < 30; i++) {
      const partner = list[i];
      const pair = [demo.id, partner.userId].sort();
      const matchId = id(`match:${i}`);
      const existing = await tx.query(`SELECT id FROM matches WHERE user_a_id=$1 AND user_b_id=$2`, pair);
      if (existing.length) continue;
      for (const [from, to] of [[demo.id, partner.userId], [partner.userId, demo.id]]) {
        await tx.query(`INSERT INTO swipes (from_user_id,target_user_id,action,created_at) VALUES ($1,$2,'LIKE', CURRENT_TIMESTAMP - interval '30 days') ON CONFLICT DO NOTHING`, [from, to]);
      }
      await tx.query(`INSERT INTO matches (id,user_a_id,user_b_id,compatibility_score,health_level,reveal_opt_in_a,reveal_opt_in_b,created_at)
        VALUES ($1,$2,$3,$4,'HEALTHY',true,true,CURRENT_TIMESTAMP - interval '20 days')`, [matchId, ...pair, 60 + i % 35]);
      for (let j = 0; j < 8; j++) {
        await tx.query(`INSERT INTO messages (id,match_id,sender_id,text,type,created_at)
          VALUES ($1,$2,$3,$4,'TEXT',CURRENT_TIMESTAMP - ($5 * interval '1 minute'))`,
          [id(`message:${i}:${j}`), matchId, j % 2 === 0 ? demo.id : partner.userId, chats[i % chats.length][j], (30 - i) * 100 + (8 - j) * 5]);
      }
      await tx.query(`UPDATE matches SET last_message_at=(SELECT max(created_at) AT TIME ZONE 'UTC' FROM messages WHERE match_id=$1::text) WHERE id=$1::uuid`, [matchId]);
      for (let j = 0; j < 3; j++) {
        await tx.query(`INSERT INTO notifications (id,user_id,kind,title,body,read,data,created_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,CURRENT_TIMESTAMP - ($8 * interval '1 minute'))`,
          [id(`notification:${i}:${j}`), demo.id, j === 0 ? 'MATCH' : 'MESSAGE',
            j === 0 ? 'Bạn có kết nối mới' : `Tin nhắn từ ${partner.nickname}`,
            j === 0 ? `Bạn và ${partner.nickname} đã kết nối.` : chats[i % chats.length][j === 1 ? 3 : 7],
            j !== 2, JSON.stringify({ matchId }), (30 - i) * 100 + (3 - j) * 5]);
      }
    }
    // Campus authors and posts use only demo users, with synthetic anonymous aliases.
    for (let i = 0; i < 80; i++) {
      const author = list[i];
      const [community, category, text] = topics[i % topics.length];
      const authorId = id(`author:${i}`);
      const postId = id(`post:${i}`);
      await tx.query(`INSERT INTO campus_authors (id,user_id,alias,avatar_seed) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO NOTHING`,
        [authorId, author.userId, `Bạn sinh viên #${1000 + i}`, 1 + i % 20]);
      const [storedAuthor] = await tx.query(`SELECT id FROM campus_authors WHERE user_id=$1`, [author.userId]);
      await tx.query(`INSERT INTO campus_posts (id,author_id,author_alias,author_avatar_seed,content,category,community,anonymous_mode,campus,created_at,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,'FULLY_ANONYMOUS',$8,CURRENT_TIMESTAMP - ($9 * interval '1 hour'),CURRENT_TIMESTAMP - ($9 * interval '1 hour'))`,
        [postId, storedAuthor.id, `Bạn sinh viên #${1000 + i}`, 1 + i % 20, `${text} (Chủ đề demo ${i + 1})`, category, community, '', 80 - i]);
      const commenter = list[(i + 1) % 80];
      const commentAuthorId = id(`author:${(i + 1) % 80}`);
      await tx.query(`INSERT INTO campus_authors (id,user_id,alias,avatar_seed) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO NOTHING`,
        [commentAuthorId, commenter.userId, `Bạn sinh viên #${1000 + (i + 1) % 80}`, 1 + (i + 1) % 20]);
      const [storedCommenter] = await tx.query(`SELECT id FROM campus_authors WHERE user_id=$1`, [commenter.userId]);
      await tx.query(`INSERT INTO campus_post_comments (id,post_id,author_id,author_user_id,author_alias,author_avatar_seed,content,created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,CURRENT_TIMESTAMP - ($8 * interval '1 minute'))`,
        [id(`comment:${i}`), postId, storedCommenter.id, commenter.userId, `Bạn cùng trường #${2000 + i}`, 1 + i % 20, comments[i % comments.length], (80 - i) * 60 - 5]);
      await tx.query(`INSERT INTO campus_post_likes (id,post_id,user_id) VALUES ($1,$2,$3)`, [id(`like:${i}`), postId, commenter.userId]);
      await tx.query(`UPDATE campus_posts SET like_count=1,comment_count=1 WHERE id=$1`, [postId]);
    }
    await tx.query(`INSERT INTO demo_seed_runs (seed_key) VALUES ($1)`, [VERSION]);
  });
}
