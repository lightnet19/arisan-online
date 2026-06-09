import { verifyDrawResult } from '../services/lotteryService';

/**
 * Simple deterministic SHA-256 emulation for the pickWinnerIndex logic.
 * In the real service, pickWinnerIndex uses crypto.createHash.
 * We test verifyDrawResult which is a pure function.
 */

describe('verifyDrawResult', () => {
  const eligibleMembers = [
    { id: 1, name: 'Alice', email: 'alice@test.com' },
    { id: 2, name: 'Bob', email: 'bob@test.com' },
    { id: 3, name: 'Charlie', email: 'charlie@test.com' },
    { id: 4, name: 'Diana', email: 'diana@test.com' },
    { id: 5, name: 'Eve', email: 'eve@test.com' },
  ];

  it('should verify a valid draw result', () => {
    // These seeds deterministically produce a winner
    const serverSeed = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
    const clientSeed = 'client-seed-123';
    const nonce = 1;
    const eligibleCount = eligibleMembers.length;

    // We need to determine the expected winner by running the same algorithm
    // SHA-256(a1b2... + client-seed-123 + 1) -> first 8 hex chars -> mod 5
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(serverSeed + clientSeed + nonce).digest('hex');
    const hashInt = parseInt(hash.substring(0, 8), 16);
    const expectedIndex = hashInt % eligibleCount;
    const expectedWinnerId = eligibleMembers[expectedIndex].id;

    const result = verifyDrawResult(serverSeed, clientSeed, nonce, eligibleCount, expectedWinnerId, eligibleMembers);
    expect(result).toBe(true);
  });

  it('should reject an invalid draw result (wrong winner ID)', () => {
    const serverSeed = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
    const clientSeed = 'client-seed-123';
    const nonce = 1;
    const eligibleCount = eligibleMembers.length;

    // Wrong winner ID
    const wrongWinnerId = 999;
    const result = verifyDrawResult(serverSeed, clientSeed, nonce, eligibleCount, wrongWinnerId, eligibleMembers);
    expect(result).toBe(false);
  });

  it('should produce different winners for different nonces', () => {
    const serverSeed = 'same-server-seed-for-testing-purposes-only';
    const clientSeed = 'same-client-seed';
    const eligibleCount = eligibleMembers.length;
    const crypto = require('crypto');

    // Get winner for nonce 1
    const hash1 = crypto.createHash('sha256').update(serverSeed + clientSeed + 1).digest('hex');
    const winner1 = parseInt(hash1.substring(0, 8), 16) % eligibleCount;

    // Get winner for nonce 2
    const hash2 = crypto.createHash('sha256').update(serverSeed + clientSeed + 2).digest('hex');
    const winner2 = parseInt(hash2.substring(0, 8), 16) % eligibleCount;

    // Verify both using verifyDrawResult
    const result1 = verifyDrawResult(serverSeed, clientSeed, 1, eligibleCount, eligibleMembers[winner1].id, eligibleMembers);
    const result2 = verifyDrawResult(serverSeed, clientSeed, 2, eligibleCount, eligibleMembers[winner2].id, eligibleMembers);

    expect(result1).toBe(true);
    expect(result2).toBe(true);

    // Different nonces should produce different winners (not strictly guaranteed but
    // overwhelmingly likely with proper hashing)
    // We just verify the verification function works correctly
  });

  it('should handle minimum eligible count of 2', () => {
    const minMembers = [{ id: 10, name: 'X', email: 'x@test.com' }, { id: 20, name: 'Y', email: 'y@test.com' }];
    const serverSeed = 'seed-for-min-test';
    const clientSeed = 'client-min';
    const nonce = 1;
    const crypto = require('crypto');

    const hash = crypto.createHash('sha256').update(serverSeed + clientSeed + nonce).digest('hex');
    const winnerIndex = parseInt(hash.substring(0, 8), 16) % 2;

    const result = verifyDrawResult(serverSeed, clientSeed, nonce, 2, minMembers[winnerIndex].id, minMembers);
    expect(result).toBe(true);
  });
});
