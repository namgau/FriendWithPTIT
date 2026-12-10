import { EntityManager } from 'typeorm';
import { Profile } from '../database/entities';
import { expandedSeedId, expandedTopicVariants, legacyExpandedTopicTexts, previousCodeTopicTexts } from './expanded-seed';

const VERSION = 'campus-demo-code-v1';

/** Detailed, post-specific comments for the ten code-community posts (five per post). */
export const codePostCommentsV2: string[][] = [
  [
    'list(a) và a[:] chỉ tạo list ngoài mới, các list con bên trong vẫn dùng chung object. Với a = [[1, 2], [3, 4]], b = a[:], b[0].append(5) sẽ làm a cũng thành [[1, 2, 5], [3, 4]] vì b[0] is a[0]. Muốn độc lập hoàn toàn từng hàng thì mới cần deepcopy, còn gán hàng b[0] = [9] thì không ảnh hưởng a.',
    'deepcopy duyệt đệ quy toàn bộ đồ thị object và giữ bảng memo để object được dùng chung vẫn là một bản copy dùng chung, kể cả cấu trúc có vòng tham chiếu. Cái giá là chậm và tốn RAM hơn nhiều, nên mình chỉ dùng khi dữ liệu lồng nhau thật sự và các nhánh được sửa độc lập, ví dụ cấu hình dạng cây rồi chỉnh từng nhánh.',
    'Với list lồng 2 cấp gồm số/chuỗi bất biến, bản copy rẻ hơn là [row[:] for row in a] hoặc [list(row) for row in a], đủ nhanh theo số phần tử con. Cách này không đệ quy như deepcopy nên phải chắc chắn không còn cấp mutable thứ ba bên trong, ví dụ list chứa dict thì vẫn bị dùng chung dict đó.',
    'Một cách né hẳn rắc rối là đổi dữ liệu bất biến nếu được: dùng tuple thay list con, hoặc dataclass đóng băng (frozen) cho bản ghi. Khi không ai sửa được phần tử con thì copy nông không còn nguy hiểm, đổi lại mỗi lần thay đổi phải tạo object mới thay vì sửa tại chỗ.',
    'Nhớ thêm b = a mới là alias nguy hiểm nhất vì b is a, còn a += [5] với list là sửa tại chỗ nên mọi alias đều thấy, khác với a = a + [5] tạo list mới. Khi debug lỗi dữ liệu tự nhiên đổi, mình thường in id(a) và id(b) trước rồi mới xét đến deepcopy.',
  ],
  [
    'Luồng là: chạy script đồng bộ đến khi call stack rỗng, rồi xả toàn bộ microtask queue (Promise và phần nối sau await) trước khi lấy macrotask tiếp theo như callback setTimeout. Vì vậy log đồng bộ in trước, .then/await chạy kế, setTimeout(0) mới tới sau, dù delay ghi là 0 hay 5ms cũng không chen ngang được microtask.',
    'Ví dụ hay gặp: in A đồng bộ, Promise.resolve().then in B, setTimeout in C, await in D thường ra A, B, D, C. B và phần nối sau await là microtask nên được xả hết cuối lượt hiện tại, còn C nằm trong hàng đợi macrotask của timer nên luôn chậm hơn một vòng event loop.',
    'await không chạy ngay phần sau khi gặp từ khóa: hàm async tạm dừng và phần còn lại được xếp vào microtask khi promise được lắng nghe settle. Đặt nhiều await nối tiếp trong vòng lặp sẽ xen kẽ với các promise khác, trong khi Promise.all khởi động tất cả tác vụ trước rồi mới chờ kết quả chậm nhất.',
    'Promise.all khác Promise.allSettled ở chỗ nó reject ngay khi một promise lỗi, nhưng các promise còn lại vẫn chạy nền chứ không bị hủy (không có cơ chế cancel mặc định). Muốn lấy đủ kết quả kể cả lỗi từng phần thì dùng allSettled, còn muốn chờ cái đầu tiên xong thì mới là race/any.',
    'Timer còn bị trình duyệt làm chậm hơn khi tab ở nền (background throttling) và setTimeout đảm bảo không chạy trước delay chứ không đúng sát từng mili giây. Nếu cần đo thứ tự, mình log Date.now() kèm nhãn micro/macro task, nhìn timestamp là thấy microtask luôn gói gọn trong cùng một lượt.',
  ],
  [
    'Timsort quét từ trái sang phải để tìm run: đoạn tăng dần giữ nguyên, đoạn giảm dần sẽ đảo ngược thành tăng. Run ngắn dưới ngưỡng (thường 32-64 phần tử tùy bản cài) được sắp xếp bằng chèn nhị phân (binary insertion sort), run dài thì hợp nhất dần bằng merge giống merge sort nhưng lợi dụng tính sắp sẵn.',
    'Nhờ vậy dữ liệu đã sắp xếp hoặc gần sắp xếp đạt O(n), trường hợp xấu nhất vẫn O(n log n) và thuật toán ổn định (stable) nên thứ tự tương đối của phần tử bằng khóa được giữ. Quicksort trung bình cũng O(n log n) nhưng không ổn định nếu cài đặt tại chỗ, và chọn pivot tệ có thể tệ hơn nhiều.',
    'Lúc hợp nhất, Timsort dùng galloping mode: khi một run thắng liên tiếp nhiều lần thì chuyển sang tìm kiếm theo cấp số nhân thay vì so sánh từng phần tử. Với dữ liệu một phía áp đảo hẳn, số phép so sánh giảm rõ rệt, nhưng phải quản lý ngăn xếp độ dài run để giữ chi phí hợp nhất cân bằng.',
    'Đổi lại Timsort cần bộ nhớ phụ O(n) cho mảng tạm và quản lý run stack, nên với dữ liệu ngẫu nhiên hoàn toàn lợi thế gần-sắp-xếp biến mất mà vẫn trả chi phí nhận diện run. Quicksort tại chỗ tiết kiệm RAM hơn, còn sorted() của Python tiện cho dữ liệu thực tế vốn hay có sẵn đoạn có thứ tự.',
    'Ứng dụng rất thực tế là sắp xếp nhiều khóa: sort lần lượt khóa phụ rồi khóa chính dựa vào tính ổn định, hoặc các log timestamp vốn ghi theo thời gian tăng dần. Nếu dữ liệu hoàn toàn ngẫu nhiên và bộ nhớ chật, mình mới chuyển sang quicksort/introsort hoặc external sort chứ không mặc định TimSort là luôn nhanh nhất.',
  ],
  [
    'Trả reference về biến local là dangling reference: biến chỉ sống trong hàm, ra khỏi hàm thì bộ nhớ ngăn xếp bị tái sử dụng cho lời gọi khác nên giá trị đọc được lúc đúng lúc sai, đó là undefined behavior chứ không phải lỗi biên dịch. Dạng này hay xảy ra khi trả tham chiếu của biến tạm trong vòng lặp hoặc của đối tượng mới tạo trong hàm.',
    'Quy tắc mình dùng: kiểu nhỏ như int, enum, con trỏ thì truyền theo value; object lớn chỉ đọc thì const T& để tránh copy; cần sửa lại object gốc thì T&; cần biểu thị chưa có giá trị hoặc muốn gán lại đích thì dùng con trỏ. Reference luôn phải gắn ngay với một object có vòng đời đủ lâu ở phía người gọi.',
    'Với object lớn mà caller cần nhận quyền sở hữu như std::vector hay std::string, trả theo value thường tốt bất ngờ vì NRVO và move constructor chuyển quyền sở hữu vùng đệm trong O(1), không copy từng phần tử. Trả const T& chỉ tiết kiệm khi object đã tồn tại lâu dài ở phía người gọi, còn local thì không được trả như vậy.',
    'Khác biệt cốt lõi: reference không gán lại được đối tượng khác và không null được, còn con trỏ có thể null, trỏ lung tung và làm phép toán con trỏ. Quyền sở hữu duy nhất nên nói bằng std::unique_ptr, dùng chung thì shared_ptr, còn raw pointer chỉ nên là tham chiếu tạm thời không sở hữu (non-owning).',
    'Thêm const đúng chỗ cũng tránh lỗi khó debug: const T& nói với hàm là không sửa input, int* const khác const int* ở khả năng gán lại con trỏ. Khi máy không giải thích được giá trị rác trả về, mình chạy AddressSanitizer để nó bắt dangling reference ngay lần đọc đầu tiên thay vì đoán mò.',
  ],
  [
    'Mặc định HashMap của Java dùng hashCode rồi một phép xáo trộn đưa bit cao xuống thấp (h ^ (h >>> 16)) để phần bit thấp phân tán hơn, bucket = hash & (n-1) khi n là lũy thừa 2. Nếu hashCode của key yếu, ví dụ chỉ lấy một trường lặp lại nhiều, rất nhiều key dồn một bucket và tra cứu thành duyệt tuyến tính O(n) trong bucket đó.',
    'Từ Java 8, bucket là danh sách liên kết trước; khi dài >= 8 và sức chứa bảng >= 64 thì chuyển thành cây đỏ-đen (treeify) theo hash rồi thứ tự key, đưa tra cứu trong bucket từ O(n) xuống O(log n). Nếu bảng còn nhỏ < 64 nó ưu tiên resize trước, và khi bucket rút xuống <= 6 mới untreeify về danh sách.',
    'Treeify không cứu được key đổi hash sau khi đã put: sửa trường dùng trong hashCode của object mutable mà không sửa equals sẽ khiến get() tìm sai bucket và tưởng như mất key. Với key đếm từ là String thì bất biến nên an toàn, còn object tự định nghĩa thì nên bất biến hóa hoặc không sửa các trường cấu thành hashCode sau khi đã đưa vào map.',
    'Ngưỡng chuyển resize là load factor 0.75: khi số entry vượt 0.75 * capacity, bảng thường gấp đôi và phân phối lại entry, mỗi lần resize O(n) nhưng khấu hao trung bình O(1) mỗi lần put. Mình thường khởi tạo trước dung lượng cho từ điển lớn để tránh vài lần rehash ngay lúc bắt đầu chương trình.',
    'Với bài đếm từ, HashMap vẫn thắng hẳn mảng vì tra cứu từ khóa bất kỳ là O(1) trung bình thay vì quét toàn bộ từ vựng O(V). Nếu nhiều luồng cùng ghi thì cân nhắc ConcurrentHashMap, còn cần thứ tự chèn thì LinkedHashMap, nhưng đổi cấu trúc chỉ để lấy thứ tự duyệt sẽ đánh đổi tính đơn giản của HashMap thường.',
  ],
  [
    'Bất biến mình giữ là nửa trái hoặc nửa phải của [lo, hi] luôn đã sắp xếp. So a[mid] với a[hi]: nếu a[mid] <= a[hi] thì nửa phải đã sắp xếp, target nằm trong (a[mid], a[hi]] thì đi phải, còn lại đi trái. Nếu a[mid] > a[hi] thì nửa trái đã sắp xếp và so với a[lo] tương tự.',
    'Khung an toàn là vòng lặp while lo < hi, tính mid = lo + (hi-lo)/2 để tránh tràn số ở Java/C++, nếu a[mid] thuộc nửa đã sắp xếp và target nằm trong khoảng giá trị của nửa đó thì thu hẹp lo/hi về phía mid. Python không tràn int nên mid = (lo+hi)//2 được, tối quan trọng vẫn là điều kiện biên viết bằng tay.',
    'Lỗi hay gặp nhất là dùng a[mid] <= a[hi] khi mảng có phần tử trùng: các đầu mút bằng nhau khiến không kết luận được nửa nào đã sắp xếp, khi đó phải thu hẹp hi-- hoặc lo++ và chấp nhận O(n) trường hợp xấu nhất. Đề không có trùng thì không cần nhánh này, đọc kỹ đề tránh cài thừa.',
    'Test tối thiểu nên gồm mảng đã sắp xếp hẳn [0,1,2,4,5] không có điểm xoay, một phần tử, hai phần tử đổi chỗ, target bằng a[lo], a[mid], a[hi] và target không tồn tại. Mỗi test chạy tay ghi lại [lo, hi, mid] sau từng vòng là thấy ngay chỗ vòng lặp không thu hẹp đủ.',
    'Độ phức tạp của bản đúng là O(log n) thời gian và O(1) bộ nhớ phụ vì chỉ giảm một khoảng chứa đáp án. Nếu mảng xoay nhưng không còn thứ tự vòng tròn nữa thì không còn bất biến nửa đã sắp xếp, binary search không áp dụng được và phải quay về tìm kiếm tuyến tính.',
  ],
  [
    'Mỗi lời gọi hàm Python tạo một frame chứa biến cục bộ, con trỏ lệnh và ngăn xếp đánh giá; chồng frame tăng tuyến tính theo n. sys.setrecursionlimit mặc định 1000 không phải ngưỡng của thuật toán mà là hàng rào bảo vệ C stack phía dưới của CPython, vượt quá mới tăng nguy cơ tràn C stack gây crash khó kiểm soát.',
    'Python không tối ưu đuôi (tail call optimization): cách viết n = f(n-1) với accumulator tích lũy vẫn giữ đủ n frame đang chờ nhân tiếp, kết quả đúng nhưng độ sâu không giảm. Một số ngôn ngữ có TCO nhưng đừng bê kỳ vọng đó sang Python, cứ chuyển vòng lặp khi độ sâu tăng theo kích thước dữ liệu.',
    'Giai thừa bằng vòng lặp for i in range(2, n+1): r *= i chỉ giữ O(1) bộ nhớ phụ, cùng O(n) phép nhân, và thứ tự nhân các số nguyên không đổi kết quả. Đây là chỗ chuyển iteration rẻ nhất vì bài toán có trạng thái tuần tự rõ ràng, đáp án trung gian chỉ cần một biến tích lũy.',
    'Trường hợp cần đệ quy tự nhiên như duyệt cây thì thay bằng ngăn xếp tường minh (explicit stack) hoặc BFS/DFS bằng vòng lặp, nhớ điểm dừng khi cây rỗng. Tăng recursionlimit lên 100000 nghe như sửa được nhưng bản thân CPython vẫn có C stack riêng, tràn thì chương trình chết cứng thay vì báo RecursionError sạch.',
    'Khi gặp lỗi này mình in độ sâu tối đa của dữ liệu trước, rồi hỏi đáp án trung gian có cần giữ toàn bộ đường đi từ gốc không. Nếu không, vòng lặp sạch hơn; nếu có, explicit stack còn cho mình kiểm soát thứ tự duyệt và dừng sớm khi đủ kết quả, điều đệ quy ẩn đi.',
  ],
  [
    'Vec lưu phần tử trên heap trong một buffer có capacity. Khi push vượt capacity, Vec cấp buffer mới lớn hơn và chuyển phần tử sang, địa chỉ cũ bị giải phóng. Slice x = &v[0..3] đang trỏ vào buffer cũ nên Rust cấm tồn tại đồng thời một tham chiếu đang mượn với thao tác push làm thay đổi Vec.',
    'split_at_mut(mid) cắt một lần thành hai slice rời nhau [0..mid] và [mid..] với khoảng mượn rõ ràng, borrow checker chấp nhận vì chồng chéo bị loại hoàn toàn. Từ hai nửa đó có thể sửa song song hoặc chia để trị như merge sort mà không cần unsafe hay raw pointer.',
    'Giải pháp thuần an toàn khác là dùng chỉ số (index) thay cho tham chiếu khi cần sửa cấu trúc trong lúc duyệt: mỗi lần dùng lại v[i] thì tự borrow mới. Kiểu này chậm hơn một chút vì kiểm tra biên lúc chạy, nhưng né được lỗi mượn kéo dài qua thao tác thay đổi (borrow across mutation) thường gặp khi sắp xếp hay hoán vị Vec.',
    'Nếu chỉ cần duyệt từng phần tử để sửa tại chỗ mà không đổi kích thước, v.iter_mut() cho mỗi phần tử một tham chiếu sửa riêng biệt và checker hiểu các lần mượn này rời nhau. Khi thuật toán cần chèn/xóa thì tách việc mượn ra khỏi việc thay đổi cấu trúc, hoặc gom thay đổi trong một lần lặp rồi mới push sau.',
    'Bài học tổng quát là Rust cấm aliasing có thể bị sửa đổi, không phải cấm dùng slice. Hiểu rằng push có thể reallocate là hiểu vì sao con trỏ C++ thường phải lấy lại sau khi vector reallocate, điểm khác là Rust chặn ngay lúc biên dịch còn C++ để bạn tự chịu undefined behavior khi dùng con trỏ cũ.',
  ],
  [
    'Memoization là đệ quy từ trên xuống: hàm fib(n) gọi fib(n-1), fib(n-2), nhưng kết quả mỗi trạng thái được cache, nên tổng số trạng thái tính một lần là O(n) thay vì số nút của cây đệ quy mũ. Nó chỉ tính trạng thái thật sự được truy cập từ truy vấn ban đầu.',
    'Bottom-up là quy hoạch động từ dưới lên: điền bảng theo thứ tự tăng dần của bài toán con đã biết phụ thuộc. Với Fibonacci bảng là mảng O(n) bộ nhớ rồi thu được O(1) bằng hai biến lăn (rolling) vì fib(i) chỉ cần fib(i-1) và fib(i-2); đổi lại phải tự sắp xếp thứ tự chạy đúng đồ thị phụ thuộc.',
    'Chênh nhau thường không nằm ở big-O thời gian mà ở hằng số và bộ nhớ phụ của ngăn xếp: đệ quy nhớ giữ call stack sâu O(n) như bài giai thừa, còn vòng lặp bên dưới không tốn stack. Ngược lại, state graph mà chỉ một phần nhỏ được dùng thì top-down bỏ qua phần thừa một cách tự nhiên.',
    'Định nghĩa trạng thái là việc khó thật sự: trạng thái phải chứa đủ thông tin để trả lời bài toán con mà không cần lịch sử trước đó, ví dụ fib(i) hay dp[i][j] tối ưu của tiền tố. Nếu chọn trạng thái thiếu chiều thời gian hay số còn lại, memo vẫn sai dù cài đặt cache không lỗi.',
    'Mình thường kiểm chứng hai cách bằng một bảng tay nhỏ: tính fib(5) theo top-down đánh dấu trạng thái nào vào cache, rồi theo bottom-up ghi hai biến sau mỗi bước. Khi ra cùng đáp án và cùng số trạng thái O(n), khác biệt chỉ còn ở độ dễ đọc và rủi ro tràn stack.',
  ],
  [
    'Index B-tree lưu khóa theo thứ tự từ điển, nên điều kiện phải cố định tiền tố ở phía trái nhất mới thu hẹp được khoảng quét, kiểu LIKE \'ptit%\' ở dạng prefix mới tạo range scan được. Pattern mở đầu bằng % nghĩa là chuỗi cần tìm có thể ở bất cứ vị trí nào, khóa không cho điểm bắt đầu để nhảy vào cây.',
    'pg_trgm băm mỗi chuỗi thành tập trigram (nhóm 3 ký tự liên tiếp) rồi lưu bằng GIN index, truy vấn tìm chuỗi con sẽ trích trigram của mẫu cần tìm và lấy giao các danh sách posting. Nhờ đó không quét toàn bảng mà thu hẹp ứng viên rồi mới kiểm tra LIKE thật trên vài dòng đó.',
    'Chỉ số hàm cũng giải quyết được một nhánh bài toán: nếu hay lọc theo đuôi email thì index trên right(email, N) hoặc lower(email) dùng cho equality/tiền tố đã hạ chữ thường. Nhưng đuôi thay đổi độ dài tùy miền thì right(email, 13) chỉ đúng một đuôi cụ thể, không tổng quát như trigram.',
    'Đừng quên độ chọn lọc: nếu pattern khớp 60% bảng thì dù có index GIN, planner vẫn có thể chọn seq scan vì đọc toàn bảng tuần tự rẻ hơn nhảy index kèm heap fetch. Partial index chỉ nên tạo khi đoạn truy vấn lặp lại và là tập con nhỏ ổn định, ví dụ chỉ các tài khoản đang hoạt động.',
    'Cách quyết định là EXPLAIN (ANALYZE, BUFFERS) trước và sau: nhìn kế hoạch có chuyển sang Bitmap Index Scan hay không, số dòng bị loại bỏ và thời gian thực thi. Đánh đổi của GIN/trgm là ghi chậm hơn và tốn dung lượng, nên chỉ đáng khi truy vấn tìm chuỗi con xuất hiện thường xuyên trên cột lớn.',
  ],
];

/**
 * One-time rewrite of code-community seeded posts: new language/algorithm
 * topics plus detailed per-post comments. Only unedited seeded posts and
 * their demo-authored comments are touched, so author edits, likes, comment
 * counts/authors and memberships are preserved.
 */
export async function seedCampusDemoCodeContent(manager: EntityManager, profiles: Map<string, Profile>) {
  return manager.transaction(async (tx) => {
    await tx.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (seed_key varchar(100) PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now())`);
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [VERSION]);
    if ((await tx.query(`SELECT 1 FROM demo_seed_runs WHERE seed_key=$1`, [VERSION])).length) return { posts: 0, comments: 0 };
    if (profiles.size !== 110) throw new Error('Demo code content requires all 110 demo profiles');
    const list = [...profiles.values()];
    const texts = expandedTopicVariants.code.texts;
    const legacy = legacyExpandedTopicTexts.code;
    let posts = 0;
    let comments = 0;
    for (let round = 0; round < 10; round++) {
      const i = round * 8; // code is first in each round of the cyclic topic order
      const postId = expandedSeedId(`post:${i}`);
      const [post] = await tx.query(`SELECT p.id,p.content FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id JOIN users u ON u.id=a.user_id WHERE p.id=$1 AND u.id=$2 AND u.is_demo=true AND p.community='code' FOR UPDATE OF p`, [postId, list[i].userId]);
      if (!post) continue;
      const accepted = [texts[round], previousCodeTopicTexts[round], legacy, `${legacy} (Chủ đề demo ${i + 1})`];
      if (!accepted.includes(post.content)) continue;
      if (post.content !== texts[round]) {
        await tx.query(`UPDATE campus_posts SET content=$1 WHERE id=$2`, [texts[round], postId]);
      }
      posts++;
      const rows = await tx.query(`SELECT id FROM campus_post_comments WHERE post_id=$1 AND status='ACTIVE' AND author_user_id = ANY($2::uuid[]) ORDER BY created_at ASC, id ASC FOR UPDATE`, [postId, list.map((p) => p.userId)]);
      for (let idx = 0; idx < Math.min(rows.length, 5); idx++) {
        await tx.query(`UPDATE campus_post_comments SET content=$1 WHERE id=$2`, [codePostCommentsV2[round][idx], rows[idx].id]);
        comments++;
      }
    }
    await tx.query(`INSERT INTO demo_seed_runs (seed_key) VALUES ($1)`, [VERSION]);
    return { posts, comments };
  });
}
