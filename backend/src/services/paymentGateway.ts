import { CreatePaymentInvoiceParams, DisbursementParams, DisbursementResponse, PaymentInvoiceResponse, WebhookVerifyResult } from './paymentProviders/types';
import { XenditProvider } from './paymentProviders/xendit';
import { MidtransProvider } from './paymentProviders/midtrans';
import { TripayProvider } from './paymentProviders/tripay';
import { DuitkuProvider } from './paymentProviders/duitku';

const providerName = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();

function getProvider() {
  switch (providerName) {
    case 'xendit':
      return new XenditProvider();
    case 'midtrans':
      return new MidtransProvider();
    case 'tripay':
      return new TripayProvider();
    case 'duitku':
      return new DuitkuProvider();
    default:
      return new XenditProvider();
  }
}

const provider = getProvider();

export async function createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse> {
  return provider.createPaymentInvoice(params);
}

export async function verifyPaymentWebhook(rawBody: any, headers: Record<string, string | undefined>): Promise<WebhookVerifyResult> {
  return provider.verifyWebhookPayload(rawBody, headers);
}

export async function fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult> {
  return provider.fetchInvoiceStatus(invoiceReference);
}

export async function disburseFunds(params: DisbursementParams): Promise<DisbursementResponse> {
  return provider.disburseFunds(params);
}

export function getActiveProviderName(): string {
  return providerName;
}
