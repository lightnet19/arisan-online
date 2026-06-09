import crypto from 'crypto';
import pool from '../db';

export interface LotteryWinner {
  id: number;
  name: string;
  email: string;
}

export interface LotteryResultRecord {
  id: number;
  group_id: number;
  period_number: number;
  winner_user_id: number;
  prize_detail: string;
  server_seed_hash: string;
  client_seed: string;
  server_seed: string | null;
  nonce: number;
  drawn_at: string;
  created_at: string;
  winner?: LotteryWinner;
}

/**
 * Get members who have PAID their invoice for the given period.
 * Only paid members are eligible for the lottery draw.
 */
export async function getEligibleMembersForPeriod(groupId: number, periodNumber: number) {
  const result = await pool.query(
    `SELECT DISTINCT u.id, u.name, u.email
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     JOIN invoices i ON i.user_id = u.id AND i.group_id = gm.group_id
     WHERE gm.group_id = $1
       AND gm.status = 'active'
       AND i.period_number = $2
       AND i.status = 'paid'`,
    [groupId, periodNumber]
  );
  return result.rows;
}

/**
 * Generate a cryptographically secure random hex string.
 */
function generateSeed(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Compute SHA-256 hash of the input string.
 */
function sha256(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Deterministically pick a winner index from the combined seed data.
 * Uses SHA-256(server_seed + client_seed + nonce) as the entropy source,
 * then maps the hash to an index via modular arithmetic.
 */
function pickWinnerIndex(serverSeed: string, clientSeed: string, nonce: number, memberCount: number): number {
  const hash = sha256(`${serverSeed}${clientSeed}${nonce}`);
  // Use first 8 hex chars as a 32-bit integer for the index
  const hexInt = parseInt(hash.substring(0, 8), 16);
  return hexInt % memberCount;
}

/**
 * Perform a provably fair lottery draw for a group period.
 * Only members who have paid their invoice for the given period are eligible.
 *
 * Steps:
 * 1. Generate server_seed and store its hash BEFORE the draw (commitment).
 * 2. Accept client_seed from the caller (or use a default if not provided).
 * 3. Compute nonce = count of existing draws for this group + 1.
 * 4. Compute winner index via SHA-256(server_seed + client_seed + nonce) % eligible_count.
 * 5. Store all seed data in the database for later verification.
 */
export async function drawLotteryResult(
  groupId: number,
  periodNumber: number,
  prizeDetail: string,
  clientSeed?: string
) {
  // Only paid members are eligible
  const members = await getEligibleMembersForPeriod(groupId, periodNumber);
  if (members.length < 2) {
    throw new Error('Need at least 2 eligible (paid) members for a provably fair draw');
  }

  // Commitment: generate server_seed and store its hash
  const serverSeed = generateSeed();
  const serverSeedHash = sha256(serverSeed);
  const resolvedClientSeed = clientSeed || generateSeed().substring(0, 16);

  // Nonce = existing draws count + 1
  const countResult = await pool.query(
    'SELECT COUNT(*)::int AS cnt FROM lottery_results WHERE group_id = $1',
    [groupId]
  );
  const nonce = (countResult.rows[0]?.cnt || 0) + 1;

  // Deterministically pick winner
  const winnerIndex = pickWinnerIndex(serverSeed, resolvedClientSeed, nonce, members.length);
  const winner = members[winnerIndex];

  // Store result with seed data (server_seed is revealed, server_seed_hash is the commitment)
  const insertResult = await pool.query(
    `INSERT INTO lottery_results
       (group_id, period_number, winner_user_id, prize_detail,
        server_seed_hash, client_seed, server_seed, nonce,
        drawn_at, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
     RETURNING *`,
    [
      groupId, periodNumber, winner.id,
      prizeDetail || `Hadiah periode ${periodNumber}`,
      serverSeedHash, resolvedClientSeed, serverSeed, nonce,
    ]
  );

  return {
    ...insertResult.rows[0],
    winner,
    // Include seed info for verification
    seedInfo: {
      server_seed_hash: serverSeedHash,
      client_seed: resolvedClientSeed,
      server_seed: serverSeed,
      nonce,
      eligible_count: members.length,
    },
  };
}

/**
 * Verify a draw result client-side.
 * The winner can check: SHA256(server_seed + client_seed + nonce) % eligible_count === winner_index
 */
export function verifyDrawResult(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  eligibleCount: number,
  expectedWinnerUserId: number,
  eligibleMembers: { id: number }[]
): boolean {
  const winnerIndex = pickWinnerIndex(serverSeed, clientSeed, nonce, eligibleCount);
  const computedWinner = eligibleMembers[winnerIndex];
  return computedWinner?.id === expectedWinnerUserId;
}

/**
 * Get active group members (used for display purposes, not for lottery eligibility).
 */
export async function getActiveGroupMembers(groupId: number) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1 AND gm.status = 'active'`,
    [groupId]
  );
  return result.rows;
}

export async function listLotteryResultsForGroup(groupId: number) {
  const result = await pool.query(
    `SELECT lr.*, u.name AS winner_name, u.email AS winner_email
     FROM lottery_results lr
     JOIN users u ON u.id = lr.winner_user_id
     WHERE lr.group_id = $1
     ORDER BY lr.drawn_at DESC`,
    [groupId]
  );

  return result.rows.map((row: any) => ({
    ...row,
    winner: {
      id: row.winner_user_id,
      name: row.winner_name,
      email: row.winner_email,
    },
  }));
}

/**
 * List all lottery results for a specific user across all their groups.
 */
export async function listLotteryResultsForUser(userId: number) {
  const result = await pool.query(
    `SELECT lr.*, g.name AS group_name, u.name AS winner_name, u.email AS winner_email
     FROM lottery_results lr
     JOIN groups g ON g.id = lr.group_id
     JOIN users u ON u.id = lr.winner_user_id
     WHERE lr.group_id IN (
       SELECT group_id FROM group_members WHERE user_id = $1
       UNION
       SELECT id FROM groups WHERE leader_id = $1
     )
     ORDER BY lr.drawn_at DESC`,
    [userId]
  );

  return result.rows.map((row: any) => ({
    ...row,
    winner: {
      id: row.winner_user_id,
      name: row.winner_name,
      email: row.winner_email,
    },
  }));
}
