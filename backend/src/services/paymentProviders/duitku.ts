import crypto from 'crypto';
import { CreatePaymentInvoiceParams, DisbursementParams, DisbursementResponse, PaymentInvoiceResponse, PaymentProvider, WebhookVerifyResult } from './types';

const DUITKU_MERCHANT_CODE = process.env.DUITKU_MERCHANT_CODE || '';
const DUITKU_API_KEY = process.env.DUITKU_API_KEY || '';
const DUiTKU_SANDBOX_URL = 'https://sandbox.duitku.com/webapi/api/merchant/v2';

function md5(input: string): string {
  return crypto.createHash('md5').update(input).digest('hex');
}

function createSignature(merchantCode: string, apiKey: string, amount: number, merchantOrderId: string): string {
  return md5(`${merchantCode}${apiKey}${amount}${merchantOrderId}`);
}

function verifyCallbackSignature(
  merchantCode: string,
  apiKey: string,
  amount: number,
  merchantOrderId: string,
  resultCode: string,
  signature: string
): boolean {
  const expected = md5(`${merchantCode}${apiKey}${amount}${merchantOrderId}${resultCode}`);
  return expected === signature;
}

export class DuitkuProvider implements PaymentProvider {
  async createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse> {
    if (!DUITKU_MERCHANT_CODE || !DUITKU_API_KEY) {
      return {
        paymentUrl: `https://mock.duitku.local/checkout/${params.invoiceId}`,
        providerReference: `mock-duitku-${params.invoiceId}`,
        providerData: { status: 'mock' },
      };
    }

    const merchantOrderId = `arisan-invoice-${params.invoiceId}`;
    const amount = Math.round(params.amount);
    const signature = createSignature(DUITKU_MERCHANT_CODE, DUITKU_API_KEY, amount, merchantOrderId);

    const requestBody = {
      merchantCode: DUITKU_MERCHANT_CODE,
      paymentAmount: amount,
      merchantOrderId,
      productDetails: params.description,
      customerVaName: params.customerName,
      email: params.customerEmail,
      callbackUrl: `${process.env.BACKEND_URL || 'http://localhost:4000'}/api/payments/webhook`,
      returnUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/invoices/${params.invoiceId}`,
      signature,
      expiryPeriod: 1440,
    };

    const response = await fetch(`${DUiTKU_SANDBOX_URL}/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    return {
      paymentUrl: payload.paymentUrl || payload.data?.paymentUrl || '',
      providerReference: payload.merchantOrderId || payload.reference || merchantOrderId,
      providerData: payload,
    };
  }

  async verifyWebhookPayload(rawBody: any, _headers: Record<string, string | undefined>): Promise<WebhookVerifyResult> {
    const payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;

    if (DUITKU_MERCHANT_CODE && DUITKU_API_KEY) {
      const signature = payload.signature || '';
      const amount = Number(payload.amount) || 0;
      const merchantOrderId = payload.merchantOrderId || '';
      const resultCode = payload.resultCode || '00';

      const isValid = verifyCallbackSignature(
        DUITKU_MERCHANT_CODE, DUITKU_API_KEY,
        amount, merchantOrderId, resultCode, signature
      );

      if (!isValid) {
        throw new Error('Invalid DuitKu webhook signature');
      }
    }

    const resultCode = payload.resultCode || '00';
    const statusMap: Record<string, 'PAID' | 'PENDING' | 'FAILED' | 'EXPIRED'> = {
      '00': 'PAID',
      '01': 'PENDING',
      '02': 'FAILED',
      '03': 'EXPIRED',
    };

    return {
      invoiceReference: payload.merchantOrderId || payload.reference,
      paymentStatus: statusMap[resultCode] || 'PENDING',
      amount: Number(payload.amount) || undefined,
      rawPayload: payload,
    };
  }

  async fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult> {
    if (!DUITKU_MERCHANT_CODE || !DUITKU_API_KEY) {
      return {
        invoiceReference,
        paymentStatus: 'PENDING',
        rawPayload: { mock: true },
      };
    }

    const merchantOrderId = invoiceReference.replace(/^arisan-invoice-/, '');
    const signature = md5(`${DUITKU_MERCHANT_CODE}${DUITKU_API_KEY}${merchantOrderId}`);

    const requestBody = {
      merchantCode: DUITKU_MERCHANT_CODE,
      merchantOrderId,
      signature,
    };

    const response = await fetch(`${DUiTKU_SANDBOX_URL}/transactionStatus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json();
    const statusCode = payload.statusCode || '';
    const statusMap: Record<string, 'PAID' | 'PENDING' | 'FAILED' | 'EXPIRED'> = {
      '00': 'PAID',
      '01': 'PENDING',
      '02': 'FAILED',
      '03': 'EXPIRED',
    };

    return {
      invoiceReference: payload.merchantOrderId || invoiceReference,
      paymentStatus: statusMap[statusCode] || 'PENDING',
      amount: Number(payload.amount) || undefined,
      rawPayload: payload,
    };
  }

  async disburseFunds(params: DisbursementParams): Promise<DisbursementResponse> {
    // DuitKu does not have a standard disbursement API.
    // Mock implementasi untuk MVP.
    return {
      disbursementReference: `mock-duitku-disbursement-${params.withdrawalId}`,
      status: 'COMPLETED',
      providerData: {
        amount: params.amount,
        bankAccount: params.bankAccount,
        note: 'DuitKu disbursement is mock-only for MVP',
      },
    };
  }
}
