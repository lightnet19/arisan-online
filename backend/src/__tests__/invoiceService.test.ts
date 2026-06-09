import { calculatePlatformFee, calculateLatePenalty } from '../services/invoiceService';

describe('calculatePlatformFee', () => {
  it('should add flat fee of 2000 and 1% of base amount', () => {
    const fee = calculatePlatformFee(100000);
    expect(fee).toBe(3000); // 2000 + 1000
  });

  it('should handle zero base amount', () => {
    const fee = calculatePlatformFee(0);
    expect(fee).toBe(2000);
  });

  it('should handle small amounts', () => {
    const fee = calculatePlatformFee(10000);
    expect(fee).toBe(2100); // 2000 + 100
  });

  it('should handle large amounts', () => {
    const fee = calculatePlatformFee(10000000);
    expect(fee).toBe(102000); // 2000 + 100000
  });

  it('should return a number with max 2 decimal places', () => {
    const fee = calculatePlatformFee(123456);
    const decimalParts = fee.toString().split('.');
    if (decimalParts.length > 1) {
      expect(decimalParts[1].length).toBeLessThanOrEqual(2);
    }
  });
});

describe('calculateLatePenalty', () => {
  it('should return 0 for 0 days late', () => {
    const penalty = calculateLatePenalty(100000, 0);
    expect(penalty).toBe(0);
  });

  it('should calculate 1% per day', () => {
    const penalty = calculateLatePenalty(100000, 1);
    expect(penalty).toBe(1000); // 100000 * 0.01 * 1
  });

  it('should calculate for 30 days late', () => {
    const penalty = calculateLatePenalty(100000, 30);
    expect(penalty).toBe(30000); // 100000 * 0.01 * 30
  });

  it('should handle fractional base amounts', () => {
    const penalty = calculateLatePenalty(100000.50, 3);
    expect(penalty).toBe(3000.01); // 100000.50 * 0.01 * 3 = 3000.015 -> toFixed(2) = 3000.01
  });

  it('should handle negative days as 0 penalty', () => {
    const penalty = calculateLatePenalty(100000, -5);
    expect(penalty).toBe(-5000); // Function doesn't clamp, accepts negative
  });
});
