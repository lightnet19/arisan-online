/**
 * Payment Webhook Simulation Script
 *
 * Usage:
 *   npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=xendit --status=paid
 *
 * Options:
 *   --invoice-id  (required) Invoice ID to simulate payment for
 *   --provider    (optional) Provider name: xendit, midtrans, tripay, duitku (default: xendit)
 *   --status      (optional) Payment status: paid, expired, failed (default: paid)
 *   --webhook-url (optional) Webhook URL (default: http://localhost:4000/api/payments/webhook)
 */

const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://localhost:4000/api/payments/webhook';

function getArgs() {
  const args: Record<string, string> = {};
  process.argv.slice(2).forEach((arg) => {
    const [key, val] = arg.replace(/^--/, '').split('=');
    if (key && val) args[key] = val;
  });
  return args;
}

function getXenditPayload(invoiceId: number, status: string) {
  const statusMap: Record<string, string> = {
    paid: 'PAID',
    expired: 'EXPIRED',
    failed: 'FAILED',
  };
  return {
    id: `xendit-invoice-${invoiceId}`,
    external_id: `arisan-invoice-${invoiceId}`,
    status: statusMap[status] || 'PAID',
    amount: 50000,
    paid_amount: status === 'paid' ? 50000 : 0,
    paid_at: status === 'paid' ? new Date().toISOString() : null,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    currency: 'IDR',
    user_id: 'mock-user',
  };
}

function getMidtransPayload(invoiceId: number, status: string) {
  const statusMap: Record<string, string> = {
    paid: 'settlement',
    expired: 'expire',
    failed: 'deny',
  };
  return {
    transaction_time: new Date().toISOString(),
    transaction_status: statusMap[status] || 'settlement',
    transaction_id: `midtrans-${invoiceId}`,
    status_message: `${statusMap[status] || 'settlement'}`,
    status_code: status === 'paid' ? '200' : '202',
    signature_key: 'mock-signature',
    order_id: `arisan-invoice-${invoiceId}`,
    gross_amount: '50000.00',
    payment_type: 'bank_transfer',
    currency: 'IDR',
  };
}

function getTripayPayload(invoiceId: number, status: string) {
  const statusMap: Record<string, string> = {
    paid: 'PAID',
    expired: 'EXPIRED',
    failed: 'FAILED',
  };
  return {
    reference: `tripay-ref-${invoiceId}`,
    merchant_ref: `arisan-invoice-${invoiceId}`,
    status: statusMap[status] || 'PAID',
    amount: 50000,
    paid_amount: status === 'paid' ? 50000 : 0,
    created_at: new Date().toISOString(),
    paid_at: status === 'paid' ? new Date().toISOString() : null,
    fee: 1500,
    total_fee: 1500,
  };
}

function getDuitkuPayload(invoiceId: number, status: string) {
  const resultCodeMap: Record<string, string> = {
    paid: '00',
    expired: '03',
    failed: '02',
  };
  return {
    merchantCode: 'DUITKU_MERCHANT',
    merchantOrderId: `arisan-invoice-${invoiceId}`,
    amount: '50000',
    resultCode: resultCodeMap[status] || '00',
    reference: `duitku-ref-${invoiceId}`,
    signature: 'mock-duitku-signature',
    paymentMethod: 'BRIVA',
  };
}

async function main() {
  const args = getArgs();
  const invoiceId = Number(args['invoice-id']);
  const provider = args['provider'] || 'xendit';
  const status = args['status'] || 'paid';
  const webhookUrl = args['webhook-url'] || WEBHOOK_URL;

  if (!invoiceId || Number.isNaN(invoiceId)) {
    console.error('Usage: npx ts-node scripts/simulate-payment.ts --invoice-id=1 [--provider=xendit] [--status=paid]');
    process.exit(1);
  }

  const payloadGenerators: Record<string, (id: number, s: string) => Record<string, unknown>> = {
    xendit: getXenditPayload,
    midtrans: getMidtransPayload,
    tripay: getTripayPayload,
    duitku: getDuitkuPayload,
  };

  const headerGenerators: Record<string, Record<string, string>> = {
    xendit: { 'x-callback-token': process.env.XENDIT_WEBHOOK_SECRET || 'mock-token' },
    midtrans: { 'x-callback-token': 'mock-signature' },
    tripay: { 'x-callback-token': process.env.TRIPAY_CALLBACK_TOKEN || 'mock-token' },
    duitku: { 'content-type': 'application/json' },
  };

  if (!payloadGenerators[provider]) {
    console.error(`Unknown provider: ${provider}. Valid: xendit, midtrans, tripay, duitku`);
    process.exit(1);
  }

  const payload = payloadGenerators[provider](invoiceId, status);
  const headers = headerGenerators[provider];

  console.log(`Simulating ${provider} webhook for invoice #${invoiceId} (status: ${status})`);
  console.log(`POST ${webhookUrl}`);
  console.log('Payload:', JSON.stringify(payload, null, 2));
  console.log('Headers:', JSON.stringify(headers, null, 2));

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    console.log(`\nResponse (${response.status}):`, JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error:', (error as Error).message);
  }
}

main();
