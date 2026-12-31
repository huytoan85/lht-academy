/**
 * EMVCo QRCPS-MPM + NAPAS 247 VietQR Payload Builder
 */

function tlv(tag: string, value: string): string {
  const byteLen = Buffer.byteLength(value, "utf8");
  return `${tag}${String(byteLen).padStart(2, "0")}${value}`;
}

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function sanitizeTransferInfo(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50)
    .toUpperCase();
}

export function buildVietQRPayload(params: {
  bankBin: string;
  accountNumber: string;
  amountVnd?: number;
  addInfo?: string;
}): string | null {
  const cleanBin = params.bankBin.replace(/\D/g, "");
  const cleanAccount = params.accountNumber.replace(/\s+/g, "").trim();

  if (cleanBin.length !== 6 || !cleanAccount) {
    return null;
  }

  const amountInt =
    typeof params.amountVnd === "number" && Number.isFinite(params.amountVnd)
      ? Math.max(0, Math.round(params.amountVnd))
      : 0;

  const isDynamic = amountInt > 0;
  const cleanInfo = params.addInfo ? sanitizeTransferInfo(params.addInfo) : "";

  const beneficiaryInfo = tlv("00", cleanBin) + tlv("01", cleanAccount);
  const merchantAccountInfo =
    tlv("00", "A000000727") + tlv("01", beneficiaryInfo) + tlv("02", "QRIBFTTA");

  const parts: string[] = [
    tlv("00", "01"),
    tlv("01", isDynamic ? "12" : "11"),
    tlv("38", merchantAccountInfo),
    tlv("53", "704"),
  ];

  if (isDynamic) {
    parts.push(tlv("54", String(amountInt)));
  }

  parts.push(tlv("58", "VN"));

  if (cleanInfo) {
    parts.push(tlv("62", tlv("08", cleanInfo)));
  }

  const payloadWithoutCrc = parts.join("") + "6304";
  const crc = crc16CcittFalse(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}
