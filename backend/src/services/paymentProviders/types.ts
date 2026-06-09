export interface CreatePaymentInvoiceParams {
  invoiceId: number;
  amount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  description: string;
  dueDate?: string;
}

export interface PaymentInvoiceResponse {
  paymentUrl: string;
  providerReference: string;
  providerData?: Record<string, unknown>;
}

export interface DisbursementParams {
  withdrawalId: number;
  amount: number;
  bankAccount: string;
  bankCode?: string;
  accountHolderName?: string;
  description: string;
}

export interface DisbursementResponse {
  disbursementReference: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  providerData?: Record<string, unknown>;
}

export interface WebhookVerifyResult {
  invoiceReference?: string;
  paymentStatus: 'PAID' | 'PENDING' | 'FAILED' | 'EXPIRED';
  amount?: number;
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  createPaymentInvoice(params: CreatePaymentInvoiceParams): Promise<PaymentInvoiceResponse>;
  verifyWebhookPayload(rawBody: any, headers: Record<string, string | undefined>): Promise<WebhookVerifyResult>;
  fetchInvoiceStatus(invoiceReference: string): Promise<WebhookVerifyResult>;
  disburseFunds(params: DisbursementParams): Promise<DisbursementResponse>;
}
