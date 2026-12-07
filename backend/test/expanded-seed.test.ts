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
  assert.ok(feed.items.some((post: any) => post.counts.comments === 1 && post.counts.likes === 1));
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
