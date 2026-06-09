import { XenditProvider } from '../services/paymentProviders/xendit';
import { MidtransProvider } from '../services/paymentProviders/midtrans';
import { TripayProvider } from '../services/paymentProviders/tripay';
import { DuitkuProvider } from '../services/paymentProviders/duitku';

const baseParams = {
  invoiceId: 1,
  amount: 50000,
  currency: 'IDR',
  customerName: 'Test User',
  customerEmail: 'test@test.com',
  description: 'Test payment',
};

describe('Provider Contract — createPaymentInvoice', () => {
  const providers: [string, any][] = [
    ['Xendit', new XenditProvider()],
    ['Midtrans', new MidtransProvider()],
    ['Tripay', new TripayProvider()],
    ['DuitKu', new DuitkuProvider()],
  ];

  providers.forEach(([name, provider]) => {
    describe(name, () => {
      it('should return correct response shape (mock mode)', async () => {
        const result = await provider.createPaymentInvoice(baseParams);

        expect(result).toHaveProperty('paymentUrl');
        expect(result).toHaveProperty('providerReference');
        expect(result).toHaveProperty('providerData');

        expect(typeof result.paymentUrl).toBe('string');
        expect(result.paymentUrl.length).toBeGreaterThan(0);

        expect(typeof result.providerReference).toBe('string');
        expect(result.providerReference.length).toBeGreaterThan(0);
      });

      it('should include invoice ID in provider reference', async () => {
        const result = await provider.createPaymentInvoice(baseParams);
        expect(result.providerReference).toContain('1');
      });
    });
  });
});

describe('Provider Contract — verifyWebhookPayload', () => {
  const providers: [string, any, Record<string, unknown>, Record<string, string>][] = [
    ['Xendit', new XenditProvider(), { external_id: 'arisan-invoice-1', status: 'PAID', amount: 50000 }, { 'x-callback-token': 'mock' }],
    ['Midtrans', new MidtransProvider(), { order_id: 'arisan-invoice-1', transaction_status: 'settlement', gross_amount: '50000' }, {}],
    ['Tripay', new TripayProvider(), { reference: 'ref-1', merchant_ref: 'arisan-invoice-1', status: 'PAID', amount: 50000 }, { 'x-callback-token': 'mock' }],
    ['DuitKu', new DuitkuProvider(), { merchantOrderId: 'arisan-invoice-1', amount: '50000', resultCode: '00' }, {}],
  ];

  providers.forEach(([name, provider, payload, headers]) => {
    describe(name, () => {
      it('should return correct response shape', async () => {
        const raw = JSON.stringify(payload);
        const result = await provider.verifyWebhookPayload(raw, headers);

        expect(result).toHaveProperty('invoiceReference');
        expect(result).toHaveProperty('paymentStatus');
        expect(result).toHaveProperty('rawPayload');

        expect(['PAID', 'PENDING', 'FAILED', 'EXPIRED']).toContain(result.paymentStatus);
        expect(result.invoiceReference).toBeTruthy();
      });
    });
  });
});

describe('Provider Contract — fetchInvoiceStatus', () => {
  const providers: [string, any][] = [
    ['Xendit', new XenditProvider()],
    ['Midtrans', new MidtransProvider()],
    ['Tripay', new TripayProvider()],
    ['DuitKu', new DuitkuProvider()],
  ];

  providers.forEach(([name, provider]) => {
    describe(name, () => {
      it('should return correct response shape (mock mode)', async () => {
        const result = await provider.fetchInvoiceStatus('arisan-invoice-1');

        expect(result).toHaveProperty('invoiceReference');
        expect(result).toHaveProperty('paymentStatus');
        expect(result).toHaveProperty('rawPayload');

        expect(['PAID', 'PENDING', 'FAILED', 'EXPIRED']).toContain(result.paymentStatus);
      });
    });
  });
});

describe('Provider Contract — disburseFunds', () => {
  const providers: [string, any][] = [
    ['Xendit', new XenditProvider()],
    ['Midtrans', new MidtransProvider()],
    ['Tripay', new TripayProvider()],
    ['DuitKu', new DuitkuProvider()],
  ];

  const disbursementParams = {
    withdrawalId: 1,
    amount: 50000,
    bankAccount: '1234567890',
    description: 'Test disbursement',
  };

  providers.forEach(([name, provider]) => {
    describe(name, () => {
      it('should return correct response shape (mock mode)', async () => {
        const result = await provider.disburseFunds(disbursementParams);

        expect(result).toHaveProperty('disbursementReference');
        expect(result).toHaveProperty('status');
        expect(['PENDING', 'COMPLETED', 'FAILED']).toContain(result.status);
        expect(result.disbursementReference).toBeTruthy();
      });
    });
  });
});
