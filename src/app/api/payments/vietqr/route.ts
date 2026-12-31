import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getActiveVietQRBankConfig } from "@/lib/payments/bank-config";
import { buildVietQRPayload } from "@/lib/payments/vietqr-payload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  let bankBin = searchParams.get("bin")?.trim() || "";
  let accountNumber = searchParams.get("account")?.trim() || "";

  if (!bankBin || !accountNumber) {
    const cfg = await getActiveVietQRBankConfig();
    bankBin = bankBin || cfg.bankBin;
    accountNumber = accountNumber || cfg.accountNumber;
  }

  const amountParam = Number(searchParams.get("amount") || "0");
  const addInfo = searchParams.get("info") || "";

  const payload = buildVietQRPayload({
    bankBin,
    accountNumber,
    amountVnd: Number.isFinite(amountParam) ? amountParam : 0,
    addInfo,
  });

  if (!payload) {
    return NextResponse.json(
      { error: "Thông tin ngân hàng VietQR chưa hợp lệ." },
      { status: 400 }
    );
  }

  const pngBuffer = await QRCode.toBuffer(payload, {
    type: "png",
    width: 360,
    margin: 3,
    errorCorrectionLevel: "M",
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  return new NextResponse(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
    },
  });
}
