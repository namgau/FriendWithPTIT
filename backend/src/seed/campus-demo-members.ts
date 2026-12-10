import { EntityManager } from 'typeorm';
import { Profile } from '../database/entities';
import { expandedSeedId, expandedTopics } from './expanded-seed';

const VERSION = 'campus-demo-members-v1';

/** Enrol demo participants of our seeded posts once, without changing existing membership. */
export async function seedCampusDemoMembers(manager: EntityManager, profiles: Map<string, Profile>) {
  return manager.transaction(async (tx) => {
    await tx.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (seed_key varchar(100) PRIMARY KEY, completed_at timestamptz NOT NULL DEFAULT now())`);
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [VERSION]);
    if ((await tx.query(`SELECT 1 FROM demo_seed_runs WHERE seed_key=$1`, [VERSION])).length) return 0;
    if (profiles.size !== 110) throw new Error('Demo memberships require all 110 demo profiles');
    let inserted = 0;
    const members = new Map<string, string>(Array.from(profiles.entries(), ([key, profile]) => [key, profile.userId]));
    for (let i = 0; i < 80; i++) {
      const communityId = expandedTopics[i % expandedTopics.length][0];
      const ownerId = members.get(`x${String(i + 1).padStart(3, '0')}`);
      const [post] = await tx.query(`SELECT p.id FROM campus_posts p JOIN campus_authors a ON a.id=p.author_id JOIN users owner ON owner.id=a.user_id JOIN campus_communities co ON co.id=p.community WHERE p.id=$1 AND a.user_id=$2 AND owner.is_demo=true AND p.community=$3 AND p.status='ACTIVE' AND co.hidden=false AND co.requires_approval=false AND co.owner_user_id IS NULL`, [expandedSeedId(`post:${i}`), ownerId, communityId]);
      if (!post) continue;
      const rows = await tx.query(`SELECT DISTINCT u.id::text AS user_id FROM users u WHERE u.is_demo=true AND u.id::text = ANY($2::text[]) AND (u.id=$3::uuid OR EXISTS (SELECT 1 FROM campus_post_likes l WHERE l.post_id=$1 AND l.user_id=u.id) OR EXISTS (SELECT 1 FROM campus_post_comments c WHERE c.post_id=$1 AND c.author_user_id=u.id AND c.status='ACTIVE'))`, [post.id, [...members.values()], ownerId]);
      for (const row of rows) {
        const result = await tx.query(`INSERT INTO campus_community_members (user_id,community_id,status) VALUES ($1,$2,'MEMBER') ON CONFLICT (user_id,community_id) DO NOTHING RETURNING id`, [row.user_id, communityId]);
        inserted += result.length;
      }
    }
    await tx.query(`INSERT INTO demo_seed_runs (seed_key) VALUES ($1)`, [VERSION]);
    return inserted;
  });
}
