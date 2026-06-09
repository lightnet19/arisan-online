import { CreatePaymentInvoiceParams, DisbursementParams, DisbursementResponse, PaymentInvoiceResponse, PaymentProvider, WebhookVerifyResult } from './types';

const TRIPAY_API_KEY = process.env.TRIPAY_API_KEY || '';
const TRIPAY_PRIVATE_KEY = process.env.TRIPAY_PRIVATE_KEY || '';
const TRIPAY_CALLBACK_TOKEN = process.env.TRIPAY_CALLBACK_TOKEN || '';
const TRIPAY_PAYOUT_METHOD = process.env.TRIPAY_PAYOUT_METHOD || 'DISBURSEMENT';

export class TripayProvider implements PaymentProvider {
  async createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse> {
    if (!TRIPAY_API_KEY) {
      return {
        paymentUrl: `https://mock.tripay.local/checkout/${params.invoiceId}`,
        providerReference: `mock-tripay-${params.invoiceId}`,
        providerData: { status: 'mock' },
      };
    }

    const body = {
      method: 'BRIVA',
      service: 'BRIVA',
      amount: params.amount,
      merchant_ref: `arisan-invoice-${params.invoiceId}`,
      customer_name: params.customerName,
      customer_email: params.customerEmail,
      order_items: [
        {
          name: params.description,
          price: params.amount,
          quantity: 1,
        },
      ],
      return_url: process.env.FRONTEND_URL || 'http://localhost:3000',
      callback_url: `${process.env.BACKEND_URL || 'http://localhost:4000'}/api/payments/webhook`,
    };

    const response = await fetch('https://tripay.co.id/api-sandbox/transaction/create', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TRIPAY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const payload = await response.json();
    return {
      paymentUrl: payload.data?.checkout_url || '',
      providerReference: payload.data?.reference || `tripay-${params.invoiceId}`,
      providerData: payload,
    };
  }

  async verifyWebhookPayload(rawBody: any, headers: Record<string, string | undefined>): Promise<WebhookVerifyResult> {
    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
    const token = headers['x-callback-token'] || headers['X-CALLBACK-TOKEN'];

    if (TRIPAY_CALLBACK_TOKEN && token !== TRIPAY_CALLBACK_TOKEN) {
      throw new Error('Invalid Tripay webhook token');
    }

    const status = payload.status?.toUpperCase();
    return {
      invoiceReference: payload.reference || payload.merchant_ref,
      paymentStatus: status === 'PAID' ? 'PAID' : status === 'EXPIRED' ? 'EXPIRED' : status === 'PENDING' ? 'PENDING' : 'FAILED',
      amount: Number(payload.amount) || undefined,
      rawPayload: payload,
    };
  }

  async fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult> {
    if (!TRIPAY_API_KEY) {
      return {
        invoiceReference,
        paymentStatus: 'PENDING',
        rawPayload: { mock: true },
      };
    }

    const queryUrl = `https://tripay.co.id/api-sandbox/transaction/check?reference=${encodeURIComponent(invoiceReference)}`;
    const response = await fetch(queryUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${TRIPAY_API_KEY}`,
      },
    });
    const payload = await response.json();
    const data = payload.data || payload;
    const status = data?.status?.toUpperCase();

    return {
      invoiceReference: data?.reference || data?.merchant_ref || invoiceReference,
      paymentStatus: status === 'PAID' ? 'PAID' : status === 'EXPIRED' ? 'EXPIRED' : status === 'PENDING' ? 'PENDING' : 'FAILED',
      amount: Number(data?.amount) || undefined,
      rawPayload: payload,
    };
  }

  async disburseFunds(params: DisbursementParams): Promise<DisbursementResponse> {
    if (!TRIPAY_API_KEY) {
      return {
        disbursementReference: `mock-tripay-disbursement-${params.withdrawalId}`,
        status: 'COMPLETED',
        providerData: {
          amount: params.amount,
          bankAccount: params.bankAccount,
          method: TRIPAY_PAYOUT_METHOD,
        },
      };
    }

    const body = {
      method: TRIPAY_PAYOUT_METHOD,
      amount: params.amount,
      merchant_ref: `arisan-withdrawal-${params.withdrawalId}`,
      recipient_name: params.accountHolderName || 'Pemenang Arisan',
      recipient_account: params.bankAccount,
      description: params.description,
    };

    const response = await fetch('https://tripay.co.id/api-sandbox/transaction/disburse', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TRIPAY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const payload = await response.json();
    return {
      disbursementReference: payload.data?.reference || `tripay-disbursement-${params.withdrawalId}`,
      status: payload.status?.toUpperCase() === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
      providerData: payload,
    };
  }
}
