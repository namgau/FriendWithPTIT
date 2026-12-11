import { createHash } from 'node:crypto';
import { EntityManager } from 'typeorm';
import { Profile, User } from '../database/entities';

// Stable identities and one completion marker keep restarts from duplicating or
// resurrecting demo activity that somebody subsequently deleted.
const VERSION = 'expanded-demo-v1';
export function expandedSeedId(key: string): string {
  const bytes = createHash('sha256').update(`${VERSION}:${key}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = bytes.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const id = expandedSeedId;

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
/** Ten distinct texts per community. */
export const expandedTopicVariants = {
  code: {
    category: 'GENERAL',
    texts: [
      'Mình đang học Python và hay nhầm copy nông với copy sâu: với a = [[1, 2], [3, 4]] mà dùng b = a[:] rồi sửa b[0].append(5) thì a có bị đổi theo không? Khi nào mọi người mới dùng copy.deepcopy thay vì list(a) vậy?',
      'Trong JavaScript, mình tưởng await chạy tuần tự hết nên thứ tự in phải đúng thứ tự viết, nhưng thử Promise.all() với setTimeout() thì output lại đảo lên đảo xuống. Event loop xử lý microtask và macrotask theo thứ tự nào mà khiến await không đảm bảo thứ tự như mình nghĩ vậy mọi người?',
      'Python sắp xếp 100 nghìn số gần như đã có thứ tự bằng sorted() nhanh bất thường. Timsort phát hiện các đoạn đã có thứ tự sẵn (run) rồi hợp nhất chúng như thế nào so với quicksort, và trường hợp dữ liệu nào thì cách này lại không còn lợi thế nữa?',
      'Hôm trước mình viết hàm C++ trả về tham chiếu (reference) của biến local rồi chỗ dùng chạy lúc đúng lúc sai. Nên chọn truyền tham số bằng reference, con trỏ hay giá trị (value) trong trường hợp nào, nhất là khi đối tượng truyền vào khá lớn vậy mọi người?',
      'Mình dùng HashMap trong Java để đếm tần suất từ mà tự nhiên thắc mắc: nhiều key rơi vào cùng bucket thì tra cứu chậm đi đến mức nào? Cơ chế chuyển bucket thành cây đỏ-đen khi bucket phình to giúp cải thiện độ phức tạp ra sao so với chỉ dùng danh sách liên kết?',
      'Bài tìm hai số tổng bằng k trong mảng đã sắp xếp mình giải bằng hai con trỏ thì ổn, nhưng binary search tìm phần tử nhỏ nhất trong mảng đã xoay thì mình toàn sai ở điều kiện biên. Mọi người giữ bất biến (invariant) gì khi so sánh mid với a[hi] để luôn thu hẹp đúng nửa mảng vậy?',
      'Mình đệ quy tính giai thừa bằng Python, n nhỏ thì đúng mà đến n = 1500 lại dính RecursionError. Giới hạn đệ quy này do đâu mà có, và với bài như giai thừa thì chuyển sang vòng lặp thay vì tăng setrecursionlimit có phải lựa chọn đúng không?',
      'Mình mới tập Rust và bị borrowing checker chặn ở đoạn cho mượn một phần của Vec bằng slice rồi lại push thêm phần tử vào Vec đó. Vì sao push có thể làm mất hiệu lực của slice đã mượn, và split_at_mut chia Vec thành hai lát rời nhau giải quyết mâu thuẫn đó như thế nào?',
      'Fibonacci đệ quy có memoization mà mình tưởng đủ nhanh, nhưng bạn cùng lớp làm quy hoạch động từ dưới lên chỉ giữ hai biến là xong. Hai cách khác nhau ở đâu về số trạng thái thực sự tính, bộ nhớ và rủi ro tràn ngăn xếp, nhất là khi công thức chỉ phụ thuộc hai giá trị trước?',
      'Mình tạo index B-tree cho cột email trong PostgreSQL nhưng truy vấn WHERE email LIKE \'%ptit.vn\' vẫn quét toàn bảng. Vì sao index thường không giúp được pattern mở đầu bằng % như vậy, và pg_trgm với index GIN hỗ trợ tìm chuỗi con theo cơ chế nào?',
    ],
  },
  study: {
    category: 'STUDY',
    texts: [
      'Mình đang tìm cách ôn tập hiệu quả trước kỳ thi. Các bạn thường bắt đầu từ đâu?',
      'Còn khoảng hai tuần nữa là thi, mình nên ôn lại đề cũ trước hay học lại lý thuyết trước nhỉ?',
      'Mình hay quên bài sau khi đã hiểu, có cách nào ôn lại ngắn gọn vào mỗi tối không?',
      'Ôn thi mà tài liệu quá nhiều thì nên lọc phần nào trước để không bị quá tải?',
      'Nhóm học của mình thường giải thích lại bài cho nhau, cách này có giúp nhớ lâu hơn không?',
      'Mình đang làm một cuốn sổ tổng hợp công thức cho kỳ thi, các bạn có mẹo trình bày gọn không?',
      'Học một mình dễ buồn ngủ quá, mọi người có lịch học nhóm cố định vào giờ nào không?',
      'Khi làm bài tập ôn bị sai nhiều, mình nên xem lại đáp án ngay hay để hôm sau làm lại?',
      'Mình muốn chia nhỏ nội dung ôn theo từng ngày trong tuần này, lịch như vậy có hợp lý không?',
      'Trước ngày thi một hôm, các bạn thường ôn thật nhẹ hay vẫn làm thêm đề luyện?',
    ],
  },
  music: {
    category: 'GENERAL',
    texts: [
      'Dạo này mọi người nghe album nào khi học bài?',
      'Mình đang tìm playlist nhạc không lời để học buổi tối, có gợi ý nào nhẹ nhàng không?',
      'Nghe indie Việt khi làm bài tập có làm mọi người mất tập trung không?',
      'Có album piano quen thuộc nào mà các bạn hay bật lúc cần tập trung cao không?',
      'Mình hay đổi nhạc theo tâm trạng khi học, buổi nào mệt thì nên nghe thể loại gì?',
      'Nghe nhạc acoustic khi ôn bài có ổn hơn nhạc có lời nhiều không?',
      'Mọi người thường nghe một album dài hay một playlist ngắn khi ngồi học lâu?',
      'Có bản nhạc phim nào các bạn nghe hoài lúc học mà vẫn không thấy chán không?',
      'Mình muốn tạo một playlist học tập riêng, thứ tự bài nên sắp xếp thế nào cho dễ chịu?',
      'Khi học nhóm ở thư viện, bật nhạc nhỏ một mình có làm phiền người khác không nhỉ?',
    ],
  },
  cats: {
    category: 'GENERAL',
    texts: [
      'Hôm nay gặp một chú mèo rất thân thiện trên đường tới lớp.',
      'Sáng nay có một bé mèo nằm phơi nắng ngay bậc thềm gần lớp, nhìn cưng ghê.',
      'Mình vừa gặp lại bé mèo hay trốn trong bụi hoa sau giờ học, hôm nay bé chịu ra gặp người rồi.',
      'Trên đường đi ăn trưa, mình thấy một chú mèo con đang ngủ gật dưới gốc cây.',
      'Bé mèo quanh trường hôm nay có vẻ đói, lần sau mình nên mang chút đồ ăn cho bé không nhỉ?',
      'Mình tình cờ chụp được khoảnh khắc một bé mèo đang ngáp dài vào buổi chiều.',
      'Có bạn nào cũng hay gặp bé mèo vằn ở gần thư viện không, bé thân thiện lắm.',
      'Hôm nay bé mèo nhà trường lại nằm chắn lối đi, mọi người đi ngang đều phải né nhẹ.',
      'Mình thấy một bé mèo đen rất ngoan đang ngồi nhìn sinh viên ra vào cổng trường.',
      'Một ngày đẹp trời, bé mèo ở sân trường ngồi cạnh ghế đá nhìn mình học nhóm.',
    ],
  },
  food: {
    category: 'QUESTION',
    texts: [
      'Các bạn có gợi ý món ăn nhẹ quanh trường không?',
      'Quanh trường có quán bánh mì nào nóng giòn mà buổi sáng không phải chờ lâu không?',
      'Mình đang tìm món ăn nhẹ ít dầu mỡ cho bữa xế, quanh trường có sữa chua hoa quả ở đâu ngon?',
      'Bữa sáng nhanh gọn quanh trường thì xôi ở đâu bán sớm mà vẫn còn nóng vậy mọi người?',
      'Có quán ăn nhẹ nào quanh trường hợp túi tiền sinh viên mà vẫn đủ no không?',
      'Mình hay đói vào giữa buổi học, có món nhẹ nào tiện mang theo trong cặp không?',
      'Quanh trường có tiệm nào bán sữa chua trái cây tươi vào buổi chiều không nhỉ?',
      'Bạn nào biết quán bánh mì nhỏ gần trường mà topping đầy lắm không?',
      'Mình muốn tìm món ăn vặt lành mạnh hơn một chút quanh trường, mọi người gợi ý giúp với?',
      'Giữa hai tiết học ngắn, mua món gì ăn nhanh quanh trường là hợp nhất vậy?',
    ],
  },
  sport: {
    category: 'EVENT',
    texts: [
      'Cuối tuần có ai muốn rủ bạn bè cùng vận động không?',
      'Sáng cuối tuần này có ai muốn chạy bộ nhẹ nhàng ở sân trường không?',
      'Mình đang tìm nhóm đá cầu hoặc cầu lông cuối tuần, có bạn nào tham gia được không?',
      'Cuối tuần trời đẹp, có hoạt động vận động nhóm nào nhẹ nhàng ở trường không?',
      'Mình mới tập chạy bộ nên muốn tìm bạn cùng nhịp chậm cuối tuần này.',
      'Có ai muốn lập một nhóm cầu lông nhỏ chơi vào chiều thứ Bảy không?',
      'Sau tuần học căng thẳng, mọi người thường vận động thế nào vào cuối tuần?',
      'Mình đang rủ bạn cùng khởi động rồi đi bộ quanh trường vào sáng Chủ nhật.',
      'Cuối tuần này có buổi vận động nhóm nào ở sân trường để mình tham gia với không?',
      'Mình muốn thử đá cầu cùng nhóm bạn, chơi ở đâu quanh trường là tiện nhất?',
    ],
  },
  game: {
    category: 'GENERAL',
    texts: [
      'Mọi người thích board game nào để chơi cùng nhóm bạn?',
      'Cuối tuần này nhóm mình tính chơi Codenames, có mẹo nào để người mới dễ theo kịp không?',
      'Có board game nào chơi nhanh mà đông người vẫn vui, kiểu Uno hay Ma Sói tùy hôm không?',
      'Mình đang tìm board game hợp tác để cả nhóm cùng giải đố thay vì tranh nhau điểm.',
      'Nhóm bạn mình hay chơi Uno sau giờ học, còn nhóm các bạn thì sao?',
      'Mình muốn giới thiệu Ma Sói cho nhóm bạn mới, luật cơ bản nên giải thích trong bao lâu?',
      'Có trò board game nào luật dễ học trong năm phút mà chơi được sáu bảy người không?',
      'Cuối tuần chơi board game ở đâu quanh trường là tiện và yên tĩnh vậy mọi người?',
      'Mình thấy Codenames khá vui khi chia đội, còn trò nào gợi từ khóa hay tương tự không?',
      'Nhóm mình muốn thử một board game hợp tác mới, có gợi ý nào cho người mới bắt đầu không?',
    ],
  },
  photo: {
    category: 'QUESTION',
    texts: [
      'Chụp ảnh ngoài trời buổi chiều cần lưu ý điều gì nhỉ?',
      'Chụp ảnh ngoài trời lúc nắng gắt thì giữ đường chân trời thẳng bằng cách nào cho đỡ lệch khung?',
      'Buổi chiều ánh sáng vàng chụp chân dung đẹp, có cần chỉnh phơi sáng nhiều không?',
      'Mình hay chụp ngược sáng lúc hoàng hôn nhưng mặt bị tối, mọi người xử lý thế nào?',
      'Chụp ảnh cảnh trong công viên trường vào cuối chiều nên chọn góc nào cho ảnh dịu hơn?',
      'Có mẹo nào để chụp ảnh ngoài trời không bị cháy sáng khi nắng còn gắt không?',
      'Mình muốn thử chụp vài góc khác nhau cùng một cảnh rồi chọn ảnh sau, mọi người hay làm vậy không?',
      'Ảnh phong cảnh buổi chiều hay bị lệch đường chân trời, có cách canh bố cục nhanh không?',
      'Chụp ảnh nhóm ngoài sân trường lúc gần tối nên đứng hướng nào để mặt sáng hơn?',
      'Mình đang tập chụp ảnh đời thường quanh trường, giờ vàng buổi chiều có đẹp như mọi người nói không?',
    ],
  },
} as const;

/** Frozen legacy texts (one per community), used only to recognise unedited seeded posts. */
export const legacyExpandedTopicTexts: Record<string, string> = {
  code: 'Mọi người có mẹo nào chia nhỏ công việc khi làm đồ án nhóm không?',
  study: 'Mình đang tìm cách ôn tập hiệu quả trước kỳ thi. Các bạn thường bắt đầu từ đâu?',
  music: 'Dạo này mọi người nghe album nào khi học bài?',
  cats: 'Hôm nay gặp một chú mèo rất thân thiện trên đường tới lớp.',
  food: 'Các bạn có gợi ý món ăn nhẹ quanh trường không?',
  sport: 'Cuối tuần có ai muốn rủ bạn bè cùng vận động không?',
  game: 'Mọi người thích board game nào để chơi cùng nhóm bạn?',
  photo: 'Chụp ảnh ngoài trời buổi chiều cần lưu ý điều gì nhỉ?',
};

/** Previous code-community texts, used only to recognise unedited seeded posts. */
export const previousCodeTopicTexts: string[] = [
  'Mọi người có mẹo nào chia nhỏ công việc khi làm đồ án nhóm không?',
  'Nhóm mình đang chia phần giao diện và xử lý dữ liệu, mọi người thường phân công theo cách nào?',
  'Làm đồ án nhóm hay bị dồn việc ở cuối, có cách nào giữ tiến độ đều từ đầu không?',
  'Mình đang tập viết README cho project nhóm, phần nào nên có để mọi người dễ theo dõi?',
  'Khi một thành viên trong nhóm bị chậm tiến độ, các bạn xử lý nhẹ nhàng thế nào?',
  'Nhóm mình dùng bảng công việc chung rồi, mọi người có thói quen cập nhật tiến độ ra sao?',
  'Làm việc nhóm mà mỗi người hiểu yêu cầu một kiểu thì nên họp lại ở bước nào?',
  'Mình muốn thử chia project thành các đầu việc nhỏ hơn, mỗi tuần làm một phần có ổn không?',
  'Có bạn nào từng làm đồ án theo sprint ngắn một tuần cho mình xin kinh nghiệm với?',
  'Phần khó nhất khi làm đồ án nhóm với mình là thống nhất ý tưởng trước khi code, nhóm bạn thì sao?',
];

const communityOrder = ['code', 'study', 'music', 'cats', 'food', 'sport', 'game', 'photo'] as const;
// Cyclic order preserves each seeded post's original author, community and timestamp.
export const expandedTopics = Array.from({ length: 10 }, (_, round) =>
  communityOrder.map((community) => {
    const spec = expandedTopicVariants[community];
    return [community, spec.category, spec.texts[round]] as const;
  }),
).flat();
const topics = expandedTopics;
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
        [postId, storedAuthor.id, `Bạn sinh viên #${1000 + i}`, 1 + i % 20, text, category, community, '', 80 - i]);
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
