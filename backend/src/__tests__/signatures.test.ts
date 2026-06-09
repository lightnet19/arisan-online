// Providers are dynamically imported in each test to ensure fresh env vars

describe('XenditProvider — Webhook Signature', () => {
  it('should accept valid webhook with correct token', async () => {
    jest.resetModules();
    process.env.XENDIT_WEBHOOK_SECRET = 'valid-secret';
    const { XenditProvider: Xp } = await import('../services/paymentProviders/xendit');
    const provider = new Xp();
    const payload = JSON.stringify({ external_id: 'arisan-invoice-1', status: 'PAID', amount: 50000 });
    const headers = { 'x-callback-token': 'valid-secret' };

    const result = await provider.verifyWebhookPayload(payload, headers);
    expect(result.paymentStatus).toBe('PAID');
    expect(result.invoiceReference).toBe('arisan-invoice-1');
  });

  it('should reject webhook with wrong token', async () => {
    jest.resetModules();
    process.env.XENDIT_WEBHOOK_SECRET = 'valid-secret';
    const { XenditProvider: Xp } = await import('../services/paymentProviders/xendit');
    const provider = new Xp();
    const payload = JSON.stringify({ external_id: 'arisan-invoice-1', status: 'PAID' });
    const headers = { 'x-callback-token': 'wrong-token' };

    await expect(provider.verifyWebhookPayload(payload, headers)).rejects.toThrow('Invalid Xendit webhook token');
  });

  it('should accept webhook when no secret configured (mock mode)', async () => {
    jest.resetModules();
    delete process.env.XENDIT_WEBHOOK_SECRET;
    const { XenditProvider: Xp } = await import('../services/paymentProviders/xendit');
    const provider = new Xp();
    const payload = JSON.stringify({ external_id: 'arisan-invoice-1', status: 'PAID' });
    const headers = { 'x-callback-token': 'anything' };

    const result = await provider.verifyWebhookPayload(payload, headers);
    expect(result.paymentStatus).toBe('PAID');
  });
});

describe('MidtransProvider — Webhook Signature', () => {
  it('should handle status mapping correctly', async () => {
    jest.resetModules();
    delete process.env.MIDTRANS_WEBHOOK_KEY;
    const { MidtransProvider: Mp } = await import('../services/paymentProviders/midtrans');
    const provider = new Mp();
    const payload = JSON.stringify({ order_id: 'arisan-invoice-1', transaction_status: 'settlement', gross_amount: '50000' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.paymentStatus).toBe('PAID');
  });

  it('should map capture status as PAID', async () => {
    jest.resetModules();
    const { MidtransProvider: Mp } = await import('../services/paymentProviders/midtrans');
    const provider = new Mp();
    const payload = JSON.stringify({ order_id: 'arisan-invoice-1', transaction_status: 'capture', gross_amount: '50000' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.paymentStatus).toBe('PAID');
  });

  it('should map pending status correctly', async () => {
    jest.resetModules();
    const { MidtransProvider: Mp } = await import('../services/paymentProviders/midtrans');
    const provider = new Mp();
    const payload = JSON.stringify({ order_id: 'arisan-invoice-1', transaction_status: 'pending', gross_amount: '50000' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.paymentStatus).toBe('PENDING');
  });
});

describe('TripayProvider — Webhook Signature', () => {
  it('should accept valid webhook with correct token', async () => {
    jest.resetModules();
    process.env.TRIPAY_CALLBACK_TOKEN = 'valid-token';
    const { TripayProvider: Tp } = await import('../services/paymentProviders/tripay');
    const provider = new Tp();
    const payload = JSON.stringify({ reference: 'tripay-ref-1', merchant_ref: 'arisan-invoice-1', status: 'PAID', amount: 50000 });
    const headers = { 'x-callback-token': 'valid-token' };

    const result = await provider.verifyWebhookPayload(payload, headers);
    expect(result.paymentStatus).toBe('PAID');
  });

  it('should reject webhook with wrong token', async () => {
    jest.resetModules();
    process.env.TRIPAY_CALLBACK_TOKEN = 'valid-token';
    const { TripayProvider: Tp } = await import('../services/paymentProviders/tripay');
    const provider = new Tp();
    const payload = JSON.stringify({ reference: 'tripay-ref-1', status: 'PAID' });
    const headers = { 'x-callback-token': 'wrong-token' };

    await expect(provider.verifyWebhookPayload(payload, headers)).rejects.toThrow('Invalid Tripay webhook token');
  });
});

describe('DuitkuProvider — Webhook Signature', () => {
  it('should parse PAID status from resultCode 00', async () => {
    jest.resetModules();
    process.env.DUITKU_MERCHANT_CODE = '';
    process.env.DUITKU_API_KEY = '';
    const { DuitkuProvider: Dp } = await import('../services/paymentProviders/duitku');
    const provider = new Dp();
    const payload = JSON.stringify({ merchantOrderId: 'arisan-invoice-1', amount: '50000', resultCode: '00', reference: 'ref-1' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.paymentStatus).toBe('PAID');
  });

  it('should parse EXPIRED status from resultCode 03', async () => {
    jest.resetModules();
    const { DuitkuProvider: Dp } = await import('../services/paymentProviders/duitku');
    const provider = new Dp();
    const payload = JSON.stringify({ merchantOrderId: 'arisan-invoice-1', amount: '50000', resultCode: '03' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.paymentStatus).toBe('EXPIRED');
  });

  it('should return invoice reference from merchantOrderId', async () => {
    jest.resetModules();
    const { DuitkuProvider: Dp } = await import('../services/paymentProviders/duitku');
    const provider = new Dp();
    const payload = JSON.stringify({ merchantOrderId: 'arisan-invoice-42', amount: '50000', resultCode: '00' });

    const result = await provider.verifyWebhookPayload(payload, {});
    expect(result.invoiceReference).toBe('arisan-invoice-42');
  });
});
