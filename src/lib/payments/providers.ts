import crypto from "crypto";
import type { PaymentProviderId } from "./types";

export interface ProviderStatus {
  id: PaymentProviderId;
  name: string;
  configured: boolean;
  description: string;
}

export interface VietQRBankConfig {
  bankBin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  bankBranch: string;
  configured: boolean;
}

export interface DbBankSettings {
  bank_bin?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_name?: string | null;
  bank_branch?: string | null;
}

export function resolveVietQRBankConfig(
  dbSettings?: DbBankSettings | null
): VietQRBankConfig {
  const bankBin =
    dbSettings?.bank_bin?.trim() || process.env.VIETQR_BANK_BIN?.trim() || "";
  const bankName =
    dbSettings?.bank_name?.trim() || process.env.BANK_NAME?.trim() || "";
  const accountNumber =
    dbSettings?.bank_account_number?.trim() ||
    process.env.BANK_ACCOUNT_NUMBER?.trim() ||
    "";
  const accountName =
    dbSettings?.bank_account_name?.trim() ||
    process.env.BANK_ACCOUNT_NAME?.trim() ||
    "";
  const bankBranch = dbSettings?.bank_branch?.trim() || "";

  return {
    bankBin,
    bankName,
    accountNumber,
    accountName,
    bankBranch,
    configured: Boolean(bankBin && accountNumber && accountName),
  };
}

export function getVietQRBankConfig(): VietQRBankConfig {
  return resolveVietQRBankConfig(null);
}

export function buildVietQRImageUrl(params: {
  amountVnd: number;
  orderCode: string;
  bankConfig?: VietQRBankConfig;
}): string | null {
  const cfg = params.bankConfig ?? getVietQRBankConfig();
  if (!cfg.configured) return null;

  const info = encodeURIComponent(params.orderCode);
  const accName = encodeURIComponent(cfg.accountName);
  return `https://img.vietqr.io/image/${cfg.bankBin}-${cfg.accountNumber}-compact2.png?amount=${params.amountVnd}&addInfo=${info}&accountName=${accName}`;
}

export function getPaymentProvidersStatus(
  bankConfig?: VietQRBankConfig
): ProviderStatus[] {
  const vietqr = bankConfig ?? getVietQRBankConfig();
  const payosConfigured = Boolean(
    process.env.PAYOS_CLIENT_ID &&
      process.env.PAYOS_API_KEY &&
      process.env.PAYOS_CHECKSUM_KEY
  );
  const vnpayConfigured = Boolean(
    process.env.VNPAY_TMN_CODE && process.env.VNPAY_HASH_SECRET
  );

  return [
    {
      id: "vietqr",
      name: "Chuyển khoản ngân hàng (VietQR)",
      configured: vietqr.configured || Boolean(vietqr.accountNumber),
      description:
        "Quét mã QR hoặc chuyển khoản đúng mã đơn hàng. Admin đối soát hoặc webhook ngân hàng sẽ kích hoạt quyền học.",
    },
    {
      id: "payos",
      name: "Cổng thanh toán PayOS",
      configured: payosConfigured,
      description: payosConfigured
        ? "Đã kết nối PayOS — xác nhận tự động qua webhook."
        : "Chưa kích hoạt (cần cấu hình PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY).",
    },
    {
      id: "vnpay",
      name: "Cổng thanh toán VNPay",
      configured: vnpayConfigured,
      description: vnpayConfigured
        ? "Đã kết nối VNPay — xác nhận tự động qua IPN/webhook."
        : "Chưa kích hoạt (cần cấu hình VNPAY_TMN_CODE, VNPAY_HASH_SECRET).",
    },
  ];
}

/**
 * Verifies PayOS HMAC-SHA256 webhook signature over sorted data fields.
 */
export function verifyPayOSSignature(
  data: Record<string, unknown>,
  receivedSignature: string | null | undefined
): boolean {
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY;
  if (!checksumKey || !receivedSignature) return false;

  const sortedKeys = Object.keys(data).sort();
  const queryString = sortedKeys
    .map((key) => {
      const val = data[key];
      return `${key}=${val === null || val === undefined ? "" : String(val)}`;
    })
    .join("&");

  const expected = crypto
    .createHmac("sha256", checksumKey)
    .update(queryString)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(receivedSignature, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Verifies VNPay HMAC-SHA512 IPN/webhook signature.
 */
export function verifyVNPaySignature(
  params: Record<string, string>,
  receivedSecureHash: string | null | undefined
): boolean {
  const secret = process.env.VNPAY_HASH_SECRET;
  if (!secret || !receivedSecureHash) return false;

  const sortedKeys = Object.keys(params)
    .filter((k) => k !== "vnp_SecureHash" && k !== "vnp_SecureHashType")
    .sort();

  const signData = sortedKeys
    .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, "+")}`)
    .join("&");

  const expected = crypto
    .createHmac("sha512", secret)
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected.toLowerCase(), "utf-8"),
      Buffer.from(receivedSecureHash.toLowerCase(), "utf-8")
    );
  } catch {
    return false;
  }
}
