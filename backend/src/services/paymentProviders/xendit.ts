import { Buffer } from 'node:buffer';
import { CreatePaymentInvoiceParams, DisbursementParams, DisbursementResponse, PaymentInvoiceResponse, PaymentProvider, WebhookVerifyResult } from './types';

const XENDIT_API_KEY = process.env.XENDIT_API_KEY || '';
const XENDIT_WEBHOOK_SECRET = process.env.XENDIT_WEBHOOK_SECRET || '';
const XENDIT_PAYOUT_BANK_CODE = process.env.XENDIT_PAYOUT_BANK_CODE || 'BCA';
const XENDIT_PAYOUT_ACCOUNT_HOLDER = process.env.XENDIT_PAYOUT_ACCOUNT_HOLDER || 'Arisan Digital';

function buildAuthHeader() {
  return `Basic ${Buffer.from(`${XENDIT_API_KEY}:`).toString('base64')}`;
}

export class XenditProvider implements PaymentProvider {
  async createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse> {
    if (!XENDIT_API_KEY) {
      return {
        paymentUrl: `https://mock.xendit.local/invoice/${params.invoiceId}`,
        providerReference: `mock-xendit-${params.invoiceId}`,
        providerData: { status: 'mock' },
      };
    }

    const requestBody = {
      external_id: `arisan-invoice-${params.invoiceId}`,
      amount: params.amount,
      payer_email: params.customerEmail,
      description: params.description,
      invoice_duration: 86400,
      should_send_email: false,
      success_redirect_url: process.env.FRONTEND_URL || 'http://localhost:3000',
    };

    const response = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        Authorization: buildAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    return {
      paymentUrl: payload.invoice_url || payload.payment_url || '',
      providerReference: payload.id || payload.external_id || `xendit-${params.invoiceId}`,
      providerData: payload,
    };
  }

  async verifyWebhookPayload(rawBody: any, headers: Record<string, string | undefined>): Promise<WebhookVerifyResult> {
    const token = headers['x-callback-token'] || headers['X-CALLBACK-TOKEN'];
    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;

    if (XENDIT_WEBHOOK_SECRET && token !== XENDIT_WEBHOOK_SECRET) {
      throw new Error('Invalid Xendit webhook token');
    }

    const status = payload.status?.toUpperCase();
    const result: WebhookVerifyResult = {
      invoiceReference: payload.external_id || payload.id,
      paymentStatus: status === 'PAID' ? 'PAID' : status === 'EXPIRED' ? 'EXPIRED' : status === 'PENDING' ? 'PENDING' : 'FAILED',
      amount: Number(payload.amount) || undefined,
      rawPayload: payload,
    };

    return result;
  }

  async fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult> {
    if (!XENDIT_API_KEY) {
      return {
        invoiceReference,
        paymentStatus: 'PENDING',
        rawPayload: { mock: true },
      };
    }

    let payload: any;
    let response = await fetch(`https://api.xendit.co/v2/invoices/${encodeURIComponent(invoiceReference)}`, {
      method: 'GET',
      headers: { Authorization: buildAuthHeader() },
    });

    if (response.status === 404) {
      const fallbackUrl = `https://api.xendit.co/v2/invoices?external_id=${encodeURIComponent(invoiceReference)}`;
      response = await fetch(fallbackUrl, {
        method: 'GET',
        headers: { Authorization: buildAuthHeader() },
      });
      const listPayload = await response.json();
      payload = Array.isArray(listPayload) ? listPayload[0] : listPayload;
    } else {
      payload = await response.json();
    }

    const status = payload?.status?.toUpperCase();
    return {
      invoiceReference: payload?.external_id || payload?.id || invoiceReference,
      paymentStatus: status === 'PAID' ? 'PAID' : status === 'EXPIRED' ? 'EXPIRED' : status === 'PENDING' ? 'PENDING' : 'FAILED',
      amount: Number(payload?.amount) || undefined,
      rawPayload: payload || {},
    };
  }

  async disburseFunds(params: DisbursementParams): Promise<DisbursementResponse> {
    if (!XENDIT_API_KEY) {
      return {
        disbursementReference: `mock-xendit-disbursement-${params.withdrawalId}`,
        status: 'COMPLETED',
        providerData: {
          amount: params.amount,
          bankAccount: params.bankAccount,
          bankCode: params.bankCode || XENDIT_PAYOUT_BANK_CODE,
        },
      };
    }

    const requestBody = {
      external_id: `arisan-withdrawal-${params.withdrawalId}`,
      bank_code: params.bankCode || XENDIT_PAYOUT_BANK_CODE,
      account_holder_name: params.accountHolderName || XENDIT_PAYOUT_ACCOUNT_HOLDER,
      account_number: params.bankAccount,
      amount: params.amount,
      description: params.description,
    };

    const response = await fetch('https://api.xendit.co/v2/disbursements', {
      method: 'POST',
      headers: {
        Authorization: buildAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    return {
      disbursementReference: payload.id || payload.external_id || `xendit-disbursement-${params.withdrawalId}`,
      status: payload.status?.toUpperCase() === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
      providerData: payload,
    };
  }
}
