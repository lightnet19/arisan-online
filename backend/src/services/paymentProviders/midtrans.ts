import { Buffer } from 'node:buffer';
import { CreatePaymentInvoiceParams, DisbursementParams, DisbursementResponse, PaymentInvoiceResponse, PaymentProvider, WebhookVerifyResult } from './types';

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const MIDTRANS_WEBHOOK_KEY = process.env.MIDTRANS_WEBHOOK_KEY || '';
const MIDTRANS_PAYOUT_BANK = process.env.MIDTRANS_PAYOUT_BANK || 'bca';
const MIDTRANS_PAYOUT_ACCOUNT_NAME = process.env.MIDTRANS_PAYOUT_ACCOUNT_NAME || 'Arisan Digital';

function buildAuthHeader() {
  return `Basic ${Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString('base64')}`;
}

export class MidtransProvider implements PaymentProvider {
  async createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse> {
    if (!MIDTRANS_SERVER_KEY) {
      return {
        paymentUrl: `https://mock.midtrans.local/checkout/${params.invoiceId}`,
        providerReference: `mock-midtrans-${params.invoiceId}`,
        providerData: { status: 'mock' },
      };
    }

    const requestBody = {
      transaction_details: {
        order_id: `arisan-invoice-${params.invoiceId}`,
        gross_amount: params.amount,
      },
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail,
      },
      item_details: [
        {
          id: params.invoiceId,
          price: params.amount,
          quantity: 1,
          name: params.description,
        },
      ],
    };

    const response = await fetch('https://app.sandbox.midtrans.com/snap/v1/transactions', {
      method: 'POST',
      headers: {
        Authorization: buildAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    return {
      paymentUrl: payload.redirect_url || payload.payment_url || '',
      providerReference: payload.token || payload.transaction_id || `midtrans-${params.invoiceId}`,
      providerData: payload,
    };
  }

  async verifyWebhookPayload(rawBody: any, headers: Record<string, string | undefined>): Promise<WebhookVerifyResult> {
    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
    const signatureKey = headers['x-callback-token'] || headers['X-CALLBACK-TOKEN'] || headers['X-MIDTRANS-SIGNATURE'];

    if (MIDTRANS_WEBHOOK_KEY && signatureKey) {
      const expectedSignature = this.createSignature(payload.order_id, payload.status_code, payload.gross_amount);
      if (signatureKey !== expectedSignature) {
        throw new Error('Invalid Midtrans webhook signature');
      }
    }

    const status = payload.transaction_status?.toUpperCase();
    let paymentStatus: 'PAID' | 'PENDING' | 'FAILED' = 'FAILED';
    if (status === 'SETTLEMENT' || status === 'CAPTURE') {
      paymentStatus = 'PAID';
    } else if (status === 'PENDING') {
      paymentStatus = 'PENDING';
    }

    return {
      invoiceReference: payload.order_id,
      paymentStatus,
      amount: Number(payload.gross_amount) || undefined,
      rawPayload: payload,
    };
  }
  async fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult> {
    if (!MIDTRANS_SERVER_KEY) {
      return {
        invoiceReference,
        paymentStatus: 'PENDING',
        rawPayload: { mock: true },
      };
    }

    const response = await fetch(`https://api.sandbox.midtrans.com/v2/transactions/${encodeURIComponent(invoiceReference)}/status`, {
      method: 'GET',
      headers: { Authorization: buildAuthHeader() },
    });
    const payload = await response.json();
    const status = payload?.transaction_status?.toUpperCase();
    let paymentStatus: 'PAID' | 'PENDING' | 'FAILED' = 'FAILED';
    if (status === 'SETTLEMENT' || status === 'CAPTURE') {
      paymentStatus = 'PAID';
    } else if (status === 'PENDING') {
      paymentStatus = 'PENDING';
    }

    return {
      invoiceReference: payload?.order_id || invoiceReference,
      paymentStatus,
      amount: Number(payload?.gross_amount) || undefined,
      rawPayload: payload || {},
    };
  }

  async disburseFunds(params: DisbursementParams): Promise<DisbursementResponse> {
    if (!MIDTRANS_SERVER_KEY) {
      return {
        disbursementReference: `mock-midtrans-disbursement-${params.withdrawalId}`,
        status: 'COMPLETED',
        providerData: {
          amount: params.amount,
          bankAccount: params.bankAccount,
          bank: MIDTRANS_PAYOUT_BANK,
        },
      };
    }

    const requestBody = {
      bank: MIDTRANS_PAYOUT_BANK,
      account_holder_name: params.accountHolderName || MIDTRANS_PAYOUT_ACCOUNT_NAME,
      account_number: params.bankAccount,
      amount: params.amount,
      remark: params.description,
      external_id: `arisan-withdrawal-${params.withdrawalId}`,
    };

    const response = await fetch('https://api.sandbox.midtrans.com/v1/disburse', {
      method: 'POST',
      headers: {
        Authorization: buildAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    return {
      disbursementReference: payload.id || payload.external_id || `midtrans-disbursement-${params.withdrawalId}`,
      status: payload.status?.toUpperCase() === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
      providerData: payload,
    };
  }
  private createSignature(orderId: string, statusCode: string, grossAmount: string): string {
    const data = `${orderId}${statusCode}${grossAmount}${MIDTRANS_WEBHOOK_KEY}`;
    return require('crypto').createHash('sha512').update(data).digest('hex');
  }
}
