import { EntityManager } from 'typeorm';
import { Profile } from '../database/entities';
import { expandedSeedId, expandedTopics, legacyExpandedTopicTexts } from './expanded-seed';

const VERSION = 'campus-demo-unique-posts-v1';

/**
 * One-time rewrite of legacy seeded posts that reused one text per community.
 * Only posts still holding the exact legacy text are touched, so author edits,
 * likes, comments and memberships are preserved.
 */
export async function seedCampusDemoUniquePosts(manager: EntityManager, profiles: Map<string, Profile>) {
  return manager.transaction(async (tx) => {
    await tx.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (seed_key varchar(100) PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now())`);
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [VERSION]);
    if ((await tx.query(`SELECT 1 FROM demo_seed_runs WHERE seed_key=$1`, [VERSION])).length) return 0;
    if (profiles.size !== 110) throw new Error('Demo unique posts require all 110 demo profiles');
    const list = [...profiles.values()];
    let updated = 0;
    for (let i = 0; i < 80; i++) {
      const [community, , text] = expandedTopics[i % expandedTopics.length];
      const legacy = legacyExpandedTopicTexts[community];
      if (!legacy) continue;
      const postId = expandedSeedId(`post:${i}`);
      const [post] = await tx.query(`SELECT p.id,p.content FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id JOIN users u ON u.id=a.user_id WHERE p.id=$1 AND u.id=$2 AND u.is_demo=true AND p.community=$3 FOR UPDATE OF p`, [postId, list[i].userId, community]);
      if (!post) continue;
      if (post.content !== legacy && post.content !== `${legacy} (Chủ đề demo ${i + 1})`) continue;
      if (post.content === text) continue;
      await tx.query(`UPDATE campus_posts SET content=$1 WHERE id=$2`, [text, postId]);
      updated++;
    }
    await tx.query(`INSERT INTO demo_seed_runs (seed_key) VALUES ($1)`, [VERSION]);
    return updated;
  });
}
