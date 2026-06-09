# Payment Gateway Setup Guide

Panduan konfigurasi payment gateway untuk development dan testing sandbox.

---

## Quick Start: Mock Mode

Tanpa konfigurasi apapun, backend berjalan di **mock mode**:

```bash
# Di backend/.env, cukup set:
PAYMENT_PROVIDER=mock
# Atau biarkan semua API key kosong (default fallback ke mock)
```

Mock mode akan:
- Mengembalikan payment URL simulasi (`https://mock.{provider}.local/...`)
- Menerima webhook callback tanpa validasi signature
- Tidak memerlukan koneksi internet ke payment gateway

## Mode Sandbox

Untuk testing dengan payment gateway sungguhan (sandbox):

### 1. Daftar Akun Sandbox

| Provider | URL Pendaftaran | Fitur |
|----------|----------------|-------|
| **Xendit** | https://dashboard.xendit.co/register | Invoice, Webhook, Disbursement |
| **Midtrans** | https://dashboard.midtrans.com/register | Snap Checkout, Webhook |
| **Tripay** | https://tripay.co.id/register | Invoice, Channel BRI/BNI/Mandiri |
| **DuitKu** | https://duitku.com/register | Invoice via BRIVA, Webhook |

### 2. Setup Webhook Tunnel (ngrok)

Webhook membutuhkan URL publik yang bisa diakses dari server payment gateway:

```bash
# Install ngrok: https://ngrok.com/download

# Jalankan tunnel ke backend
ngrok http 4000

# Output:
# Forwarding https://abc123.ngrok.io -> http://localhost:4000
```

### 3. Configure Environment

Salin `backend/.env.example` ke `backend/.env` dan isi credentials:

```env
# Provider selection
PAYMENT_PROVIDER=xendit          # Ganti sesuai provider yang diuji

# Backend URL (gunakan URL ngrok untuk testing webhook)
BACKEND_URL=https://abc123.ngrok.io
FRONTEND_URL=http://localhost:3000

# Isi credentials sesuai provider yang dipilih
```

### 4. Daftarkan Webhook URL

Di dashboard masing-masing provider, daftarkan webhook URL:

| Provider | Webhook URL | Header/Callback |
|----------|-------------|-----------------|
| Xendit | `{BACKEND_URL}/api/payments/webhook` | `x-callback-token` |
| Midtrans | `{BACKEND_URL}/api/payments/webhook` | `X-MIDTRANS-SIGNATURE` |
| Tripay | `{BACKEND_URL}/api/payments/webhook` | `x-callback-token` |
| DuitKu | `{BACKEND_URL}/api/payments/webhook` | Signature di body |

---

## Provider-Specific Setup

### Xendit

1. Daftar di https://dashboard.xendit.co/register
2. Dashboard → Settings → API Keys → Copy **API Key** (Development)
3. Settings → Webhooks → Set callback URL → Copy **Verification Token**
4. Isi di `.env`:
```env
PAYMENT_PROVIDER=xendit
XENDIT_API_KEY=xnd_development_xxxxx
XENDIT_WEBHOOK_SECRET=your_verification_token
XENDIT_PAYOUT_BANK_CODE=BCA
XENDIT_PAYOUT_ACCOUNT_HOLDER=Arisan Digital
```

### Midtrans

1. Daftar di https://dashboard.midtrans.com/register
2. Dashboard → Settings → Access Keys → Copy **Server Key** (Sandbox)
3. Settings → Authentication → Copy **Signature Key**
4. Isi di `.env`:
```env
PAYMENT_PROVIDER=midtrans
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxx
MIDTRANS_WEBHOOK_KEY=your_signature_key
MIDTRANS_PAYOUT_BANK=bca
MIDTRANS_PAYOUT_ACCOUNT_NAME=Arisan Digital
```

### Tripay

1. Daftar di https://tripay.co.id/register
2. Dashboard → API Key → Copy **API Key** & **Private Key**
3. Pengaturan → Callback → Set callback URL → Copy **Callback Token**
4. Isi di `.env`:
```env
PAYMENT_PROVIDER=tripay
TRIPAY_API_KEY=your_api_key
TRIPAY_PRIVATE_KEY=your_private_key
TRIPAY_CALLBACK_TOKEN=your_callback_token
TRIPAY_PAYOUT_METHOD=DISBURSEMENT
```

### DuitKu

1. Daftar di https://duitku.com/register
2. Dashboard → Informasi Merchant → Copy **Merchant Code** & **API Key**
3. Pengaturan → Callback URL → Set `{BACKEND_URL}/api/payments/webhook`
4. Isi di `.env`:
```env
PAYMENT_PROVIDER=duitku
DUITKU_MERCHANT_CODE=M12345
DUITKU_API_KEY=your_api_key
```

---

## Testing Payment Flow

### 1. Via Simulation Script

```bash
# Simulasi pembayaran untuk invoice #1 via Xendit (PAID)
npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=xendit --status=paid

# Simulasi pembayaran expired
npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=xendit --status=expired

# Dengan provider lain
npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=midtrans --status=paid
npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=tripay --status=paid
npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=duitku --status=paid
```

### 2. Via Refresh Endpoint

```bash
# Refresh status invoice dari payment gateway
curl -X POST http://localhost:4000/api/payments/invoices/1/refresh \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Manual via Payment Gateway Dashboard

Setelah create invoice via API, buka payment URL di browser:
1. Lakukan pembayaran di halaman checkout (sandbox)
2. Gunakan kartu/test credential dari provider
3. Webhook akan diterima → status invoice terupdate
4. Atau refresh manual via endpoint `/api/payments/invoices/:id/refresh`

---

## Webhook Payload Examples

### Xendit
```json
{
  "id": "xendit-invoice-1",
  "external_id": "arisan-invoice-1",
  "status": "PAID",
  "amount": 50000,
  "paid_amount": 50000
}
```

### Midtrans
```json
{
  "order_id": "arisan-invoice-1",
  "transaction_status": "settlement",
  "gross_amount": "50000.00",
  "payment_type": "bank_transfer"
}
```

### Tripay
```json
{
  "reference": "tripay-ref-1",
  "merchant_ref": "arisan-invoice-1",
  "status": "PAID",
  "amount": 50000
}
```

### DuitKu
```json
{
  "merchantCode": "M12345",
  "merchantOrderId": "arisan-invoice-1",
  "amount": "50000",
  "resultCode": "00",
  "reference": "duitku-ref-1",
  "signature": "md5hash"
}
```

---

## Verification Checklist

- [ ] `PAYMENT_PROVIDER=mock` → invoice creation returns mock payment URL
- [ ] `PAYMENT_PROVIDER=xendit` with sandbox key → real Xendit invoice created
- [ ] Simulation script → webhook received, invoice status updated
- [ ] Invoice refresh → status pulled from provider
- [ ] Late penalty calculated for overdue payments
- [ ] `npm test` — 64+ tests passing
- [ ] Frontend build — 20 pages, 0 errors
