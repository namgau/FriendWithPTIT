/** Isolated fresh database; never targets or modifies the development database. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DataSource } from 'typeorm';

const adminUrl = process.env.CAMPUS_TEST_ADMIN_URL;
const skip = adminUrl ? false : 'set CAMPUS_TEST_ADMIN_URL to run isolated PostgreSQL seed tests';
const database = `seed_it_${Date.now()}_${process.pid}`;
let admin: DataSource;
let app: any;
let ds: DataSource;

before(async () => {
  if (skip) return;
  const url = new URL(adminUrl!);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  admin = await new DataSource({ type: 'postgres', url: adminUrl }).initialize();
  await admin.query(`CREATE DATABASE ${database}`);
  url.pathname = `/${database}`;
  const boot = await new DataSource({ type: 'postgres', url: url.toString() }).initialize();
  try { await boot.query('CREATE EXTENSION postgis'); } finally { await boot.destroy(); }
  Object.assign(process.env, { DATABASE_URL: url.toString(), SEED_DEMO: 'true', DB_SYNCHRONIZE: 'true', DB_MIGRATIONS_RUN: 'false', JWT_SECRET: 'seed-test-only' });
  const { NestFactory } = require('@nestjs/core');
  const { AppModule } = require('../src/app.module');
  const { configureApp } = require('../src/app.setup');
  app = await NestFactory.create(AppModule, { logger: ['error'] });
  configureApp(app);
  await app.init();
  await app.listen(0, '127.0.0.1');
  ds = app.get(DataSource);
});

after(async () => {
  if (app) await app.close();
  if (admin) {
    try { await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`); }
    finally { await admin.destroy(); }
  }
});

test('fresh seed creates at least five times the previous baseline and coherent Campus activity', { skip }, async () => {
  const tables = ['users', 'profiles', 'swipes', 'matches', 'messages', 'notifications', 'question_answers', 'campus_posts', 'campus_post_comments', 'campus_post_likes'];
  const counts: Record<string, number> = {};
  for (const table of tables) counts[table] = Number((await ds.query(`SELECT count(*) AS n FROM ${table}`))[0].n);
  for (const [table, minimum] of Object.entries({ users: 110, profiles: 110, swipes: 55, matches: 20, messages: 170, notifications: 70, question_answers: 1410, campus_posts: 60, campus_post_comments: 60, campus_post_likes: 60 })) {
    assert.ok(counts[table] >= minimum, `${table}: ${counts[table]} < ${minimum}`);
  }
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM users WHERE NOT is_demo`))[0].n), 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM campus_posts p WHERE like_count <> (SELECT count(*) FROM campus_post_likes l WHERE l.post_id=p.id) OR comment_count <> (SELECT count(*) FROM campus_post_comments c WHERE c.post_id=p.id)`))[0].n), 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM campus_posts WHERE content LIKE '%Chủ đề demo%'`))[0].n), 0);
  const [{ posts: postCount, distinctContents }] = await ds.query(`SELECT count(*) AS posts, count(DISTINCT content) AS "distinctContents" FROM campus_posts`);
  assert.equal(Number(distinctContents), Number(postCount));
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM matches m WHERE last_message_at IS NULL AND EXISTS (SELECT 1 FROM messages WHERE match_id=m.id::text)`))[0].n), 0);
});

test('seeded profiles, conversations and Campus posts are visible through authenticated API', { skip }, async () => {
  const base = await app.getUrl();
  const login = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'demo@ptit.edu.vn', password: 'Fwp@123456' }) });
  assert.equal(login.status, 200);
  const { accessToken } = await login.json() as any;
  const get = async (path: string) => {
    const response = await fetch(base + path, { headers: { authorization: `Bearer ${accessToken}` } });
    assert.equal(response.status, 200, path);
    return await response.json() as any;
  };
  const deck = await get('/profiles/discover?limit=100');
  assert.ok(deck.total >= 90);
  const matches = await get('/matches');
  assert.ok(matches.total >= 34);
  const expanded = matches.items.find((match: any) => match.other.fullName === 'Nguyễn An Nhiên');
  assert.ok(expanded);
  const history = await get(`/matches/${expanded.id}/messages`);
  assert.equal(history.items.length, 8);
  const feed = await get('/campus/posts?limit=20');
  assert.ok(feed.items.length > 0);
  assert.ok(feed.items.some((post: any) => post.counts.comments >= 5 && post.counts.likes >= 13));
  const communities = await get('/campus/communities');
  assert.equal(communities.items.length, 8);
  assert.ok(communities.items.every((community: any) => community.memberCount >= 10));
});

test('re-running seed preserves existing edits and deleted expanded activity', { skip }, async () => {
  const [profile] = await ds.query(`SELECT p.id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='x001@demo.fwp.local'`);
  const [legacy] = await ds.query(`SELECT p.id, u.id AS user_id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='p01@demo.fwp.local'`);
  await ds.query(`UPDATE profiles SET nickname='Edited by user' WHERE id=$1`, [profile.id]);
  await ds.query(`UPDATE profiles SET nickname='Legacy edit' WHERE id=$1`, [legacy.id]);
  await ds.query(`UPDATE question_answers SET answer=99 WHERE user_id=$1`, [legacy.user_id]);
  const [post] = await ds.query(`SELECT id FROM campus_posts ORDER BY id LIMIT 1`);
  await ds.query(`DELETE FROM campus_posts WHERE id=$1`, [post.id]);
  const before = Number((await ds.query(`SELECT count(*) n FROM messages`))[0].n);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT nickname FROM profiles WHERE id=$1`, [profile.id]))[0].nickname, 'Edited by user');
  assert.equal((await ds.query(`SELECT nickname FROM profiles WHERE id=$1`, [legacy.id]))[0].nickname, 'Legacy edit');
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM question_answers WHERE user_id=$1 AND answer<>99`, [legacy.user_id]))[0].n), 0);
  assert.equal((await ds.query(`SELECT id FROM campus_posts WHERE id=$1`, [post.id])).length, 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM messages`))[0].n), before);
});

test('legacy demo nicknames are selectively migrated without touching user names or history', { skip }, async () => {
  const [legacy] = await ds.query(`SELECT p.id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='p03@demo.fwp.local'`);
  const [custom] = await ds.query(`SELECT p.id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='p02@demo.fwp.local'`);
  const [bot] = await ds.query(`SELECT p.id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='mo@demo.fwp.local'`);
  await ds.query(`UPDATE profiles SET nickname='Bộ Bikini' WHERE id=$1`, [legacy.id]);
  await ds.query(`UPDATE profiles SET nickname='Tên tự đặt' WHERE id=$1`, [custom.id]);
  await ds.query(`UPDATE profiles SET nickname='Phùng Thanh Mộ',full_name='Phùng Thanh Mộ' WHERE id=$1`, [bot.id]);
  const [message] = await ds.query(`SELECT id,text FROM messages LIMIT 1`);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT nickname FROM profiles WHERE id=$1`, [legacy.id]))[0].nickname, 'Thảo Linh');
  assert.equal((await ds.query(`SELECT nickname FROM profiles WHERE id=$1`, [custom.id]))[0].nickname, 'Tên tự đặt');
  assert.deepEqual((await ds.query(`SELECT nickname,full_name FROM profiles WHERE id=$1`, [bot.id]))[0], { nickname: 'Minh Khang', full_name: 'Nguyễn Minh Khang' });
  assert.equal((await ds.query(`SELECT text FROM messages WHERE id=$1`, [message.id]))[0].text, message.text);
});

test('fresh demo message and notification templates use updated names', { skip }, async () => {
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM messages WHERE text LIKE '%Bộ Bikini%'`))[0].n), 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM notifications WHERE title LIKE '%Lộ I I%' OR body LIKE '%Lộ I I%'`))[0].n), 0);
});

test('demo interactions are plentiful, consistent and not regenerated after deletion', { skip }, async () => {
  const [{ posts, likes, comments }] = await ds.query(`SELECT count(*) posts, sum(like_count) likes, sum(comment_count) comments FROM campus_posts`);
  assert.equal(Number(posts), 79); // An earlier test deletes one post.
  assert.ok(Number(likes) >= 900);
  assert.ok(Number(comments) >= 390);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM campus_posts p WHERE like_count <> (SELECT count(*) FROM campus_post_likes WHERE post_id=p.id) OR comment_count <> (SELECT count(*) FROM campus_post_comments WHERE post_id=p.id AND status='ACTIVE')`))[0].n), 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM campus_post_comments c JOIN users u ON u.id=c.author_user_id WHERE NOT u.is_demo`))[0].n), 0);
  const [comment] = await ds.query(`SELECT id FROM campus_post_comments ORDER BY id LIMIT 1`);
  await ds.query(`DELETE FROM campus_post_comments WHERE id=$1`, [comment.id]);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT id FROM campus_post_comments WHERE id=$1`, [comment.id])).length, 0);
});

test('demo membership seed covers participants and does not reinstate a departed member', { skip }, async () => {
  const missing = await ds.query(`WITH participants AS (
    SELECT p.community, a.user_id::text AS user_id FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id
    UNION SELECT p.community, c.author_user_id::text FROM campus_posts p JOIN campus_post_comments c ON c.post_id=p.id WHERE c.status='ACTIVE'
    UNION SELECT p.community, l.user_id::text FROM campus_posts p JOIN campus_post_likes l ON l.post_id=p.id
  ) SELECT count(*) AS n FROM participants x JOIN users u ON u.id::text=x.user_id LEFT JOIN campus_community_members m ON m.community_id=x.community AND m.user_id=x.user_id WHERE u.is_demo=true AND u.email ~ '^x[0-9]{3}@demo[.]fwp[.]local$' AND m.id IS NULL`);
  assert.equal(Number(missing[0].n), 0);
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM campus_community_members m JOIN users u ON u.id::text=m.user_id WHERE NOT u.is_demo OR u.email='demo@ptit.edu.vn'`))[0].n), 0);
  const [membership] = await ds.query(`SELECT id,user_id,community_id FROM campus_community_members LIMIT 1`);
  await ds.query(`DELETE FROM campus_community_members WHERE id=$1`, [membership.id]);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT id FROM campus_community_members WHERE user_id=$1 AND community_id=$2`, [membership.user_id, membership.community_id])).length, 0);
});

test('legacy duplicated post contents are made unique once without overwriting edits', { skip }, async () => {
  const { legacyExpandedTopicTexts } = require('../src/seed/expanded-seed');
  const posts = await ds.query(`SELECT id,community FROM campus_posts ORDER BY id`);
  assert.ok(posts.length >= 79);
  for (const post of posts) await ds.query(`UPDATE campus_posts SET content=$1 WHERE id=$2`, [legacyExpandedTopicTexts[post.community], post.id]);
  const [edited] = posts;
  await ds.query(`UPDATE campus_posts SET content='Bài demo đã được sửa, không được ghi đè.' WHERE id=$1`, [edited.id]);
  const [{ likesBefore, commentsBefore }] = await ds.query(`SELECT sum(like_count) AS "likesBefore", sum(comment_count) AS "commentsBefore" FROM campus_posts`);
  await ds.query(`DELETE FROM demo_seed_runs WHERE seed_key='campus-demo-unique-posts-v1'`);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  const [{ posts: postCount, distinctContents, likesAfter, commentsAfter }] = await ds.query(`SELECT count(*) AS posts, count(DISTINCT content) AS "distinctContents", sum(like_count) AS "likesAfter", sum(comment_count) AS "commentsAfter" FROM campus_posts`);
  assert.equal(Number(distinctContents), Number(postCount));
  assert.equal(Number((await ds.query(`SELECT count(*) n FROM (SELECT community FROM campus_posts GROUP BY community HAVING count(*) <> count(DISTINCT content)) g`))[0].n), 0);
  assert.equal((await ds.query(`SELECT content FROM campus_posts WHERE id=$1`, [edited.id]))[0].content, 'Bài demo đã được sửa, không được ghi đè.');
  assert.equal(Number(likesAfter), Number(likesBefore));
  assert.equal(Number(commentsAfter), Number(commentsBefore));
  const snapshot = await ds.query(`SELECT id,content FROM campus_posts ORDER BY id`);
  await app.get(SeedService).onApplicationBootstrap();
  assert.deepEqual(await ds.query(`SELECT id,content FROM campus_posts ORDER BY id`), snapshot);
});

test('code community posts and comments are rewritten with technical, detailed content', { skip }, async () => {
  const { previousCodeTopicTexts, expandedTopicVariants } = require('../src/seed/expanded-seed');
  const { codePostCommentsV2 } = require('../src/seed/campus-demo-code-content');
  const codeTexts = expandedTopicVariants.code.texts as string[];
  assert.equal(codeTexts.length, 10);
  assert.equal(new Set(codeTexts).size, 10);
  assert.ok(codeTexts.every((text: string) => !text.includes('đồ án') && !text.includes('chia việc') && !text.includes('thành viên trong nhóm')));
  assert.equal(codePostCommentsV2.length, 10);
  assert.ok(codePostCommentsV2.every((set: string[]) => set.length === 5 && set.every((comment: string) => comment.length >= 120)));
  const roundOf = (alias: string) => {
    const round = (Number(alias.replace(/\D/g, '')) - 1000) / 8;
    assert.ok(Number.isInteger(round) && round >= 0 && round < 10, alias);
    return round;
  };
  const posts = await ds.query(`SELECT p.id,p.like_count,p.comment_count,a.alias FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id WHERE p.community='code' ORDER BY a.alias`);
  assert.ok(posts.length >= 9);
  const beforeById = new Map(posts.map((post: any) => [post.id, { likes: Number(post.like_count), comments: Number(post.comment_count) }]));
  for (const post of posts) {
    await ds.query(`UPDATE campus_posts SET content=$1 WHERE id=$2`, [previousCodeTopicTexts[roundOf(post.alias)], post.id]);
    await ds.query(`UPDATE campus_post_comments SET content='Nhóm mình chia việc theo từng đầu mục nhỏ rồi cập nhật tiến độ mỗi tuần.' WHERE post_id=$1 AND status='ACTIVE'`, [post.id]);
  }
  const edited = posts[posts.length - 1];
  await ds.query(`UPDATE campus_posts SET content='Bài code demo đã được sửa, không được ghi đè.' WHERE id=$1`, [edited.id]);
  await ds.query(`UPDATE campus_post_comments SET content='Bình luận demo đã được sửa.' WHERE post_id=$1 AND status='ACTIVE'`, [edited.id]);
  await ds.query(`DELETE FROM demo_seed_runs WHERE seed_key='campus-demo-code-v1'`);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  const after = await ds.query(`SELECT p.id,p.content,p.like_count,p.comment_count,a.alias FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id WHERE p.community='code'`);
  assert.ok(after.length >= 9);
  for (const post of after) {
    assert.equal(Number(post.like_count), beforeById.get(post.id)?.likes);
    assert.equal(Number(post.comment_count), beforeById.get(post.id)?.comments);
    const comments = await ds.query(`SELECT content FROM campus_post_comments WHERE post_id=$1 AND status='ACTIVE' ORDER BY created_at ASC, id ASC`, [post.id]);
    if (post.id === edited.id) {
      assert.equal(post.content, 'Bài code demo đã được sửa, không được ghi đè.');
      assert.ok(comments.length > 0 && comments.every((comment: any) => comment.content === 'Bình luận demo đã được sửa.'));
      continue;
    }
    const round = roundOf(post.alias);
    assert.equal(post.content, codeTexts[round]);
    assert.ok(comments.length >= 4);
    assert.deepEqual(comments.slice(0, 5).map((comment: any) => comment.content), codePostCommentsV2[round].slice(0, comments.length));
    assert.ok(comments.every((comment: any) => !comment.content.includes('đồ án') && !comment.content.includes('chia việc') && !comment.content.includes('tiến độ')));
  }
  const snapshotPosts = await ds.query(`SELECT id,content FROM campus_posts WHERE community='code' ORDER BY id`);
  const snapshotComments = await ds.query(`SELECT c.id,c.content FROM campus_post_comments c JOIN campus_posts p ON p.id=c.post_id WHERE p.community='code' ORDER BY c.id`);
  await app.get(SeedService).onApplicationBootstrap();
  assert.deepEqual(await ds.query(`SELECT id,content FROM campus_posts WHERE community='code' ORDER BY id`), snapshotPosts);
  assert.deepEqual(await ds.query(`SELECT c.id,c.content FROM campus_post_comments c JOIN campus_posts p ON p.id=c.post_id WHERE p.community='code' ORDER BY c.id`), snapshotComments);
});

test('demo account major is personalized to AI without overwriting hand edits', { skip }, async () => {
  const [demo] = await ds.query(`SELECT p.id FROM profiles p JOIN users u ON u.id=p.user_id WHERE u.email='demo@ptit.edu.vn'`);
  assert.ok(demo);
  await ds.query(`UPDATE profiles SET major='Kỹ thuật Phần mềm' WHERE id=$1`, [demo.id]);
  const { SeedService } = require('../src/seed/seed.service');
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT major FROM profiles WHERE id=$1`, [demo.id]))[0].major, 'Trí tuệ nhân tạo');
  await ds.query(`UPDATE profiles SET major='Ngành tự sửa' WHERE id=$1`, [demo.id]);
  await app.get(SeedService).onApplicationBootstrap();
  assert.equal((await ds.query(`SELECT major FROM profiles WHERE id=$1`, [demo.id]))[0].major, 'Ngành tự sửa');
  await ds.query(`UPDATE profiles SET major='Trí tuệ nhân tạo' WHERE id=$1`, [demo.id]);
});
