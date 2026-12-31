"use client";

import { useState } from "react";
import { Check, Copy, Download, Smartphone } from "lucide-react";
import { formatVND } from "@/lib/utils";

interface VietQRCardProps {
  qrUrl: string;
  orderCode: string;
  amountVnd: number;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  bankBranch?: string;
  compact?: boolean;
  caption?: string;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Sao chép ${label}`}
      className="inline-flex items-center gap-1 rounded-lg border border-[#102B50]/15 bg-white px-2 py-1 text-[11px] font-semibold text-[#102B50] transition-colors hover:border-[#43C8F5] hover:text-[#07172B] cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600" />
          <span className="text-emerald-700">Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3 text-[#102B50]/65" />
          <span>Chép</span>
        </>
      )}
    </button>
  );
}

export function VietQRCard({
  qrUrl,
  orderCode,
  amountVnd,
  bankName,
  accountNumber,
  accountName,
  bankBranch,
  compact = false,
  caption,
}: VietQRCardProps) {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-[#102B50]/15 bg-white shadow-sm">
      {/* Top VietQR + NAPAS 247 Brand Header */}
      <div className="flex items-center justify-between border-b border-[#102B50]/10 bg-gradient-to-r from-[#F4F7FB] via-white to-[#F4F7FB] px-4 py-3">
        <div className="flex items-center gap-2">
          <svg
            viewBox="0 0 32 32"
            className="h-6 w-6 shrink-0"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="7" fill="#E11D48" />
            <path
              d="M8.5 9.5L16 23L23.5 9.5H19.6L16 16.4L12.4 9.5H8.5Z"
              fill="#FFFFFF"
            />
            <rect x="20" y="20" width="4" height="4" rx="1" fill="#FFFFFF" />
          </svg>
          <span className="text-base font-extrabold tracking-tight text-[#07172B]">
            Viet<span className="text-[#E11D48]">QR</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#005BAA] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white">
          napas <span className="text-[#43C8F5]">247</span>
        </span>
      </div>

      {/* Body */}
      <div
        className={
          compact
            ? "flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-start"
            : "flex flex-col items-center gap-5 p-6"
        }
      >
        {/* QR Frame */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div className="relative rounded-2xl border-2 border-[#102B50]/15 bg-white p-2.5 shadow-inner">
            <img
              src={qrUrl}
              alt={`VietQR ${orderCode}`}
              className={
                compact
                  ? "h-44 w-44 object-contain"
                  : "h-60 w-60 object-contain"
              }
            />
          </div>
          <a
            href={qrUrl}
            download={`VietQR-${orderCode}.png`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#102B50]/15 bg-[#F4F7FB] px-3 py-1.5 text-xs font-bold text-[#102B50] transition-colors hover:border-[#43C8F5] hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            Tải ảnh QR về máy
          </a>
        </div>

        {/* Account Details + Hint */}
        <div className="w-full flex-1 space-y-3 text-xs">
          {caption && (
            <p className="text-xs font-bold text-[#07172B]">{caption}</p>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-[#43C8F5]/40 bg-[#43C8F5]/10 px-3 py-2 text-[11px] text-[#07172B]">
            <Smartphone className="h-4 w-4 shrink-0 text-[#102B50] mt-0.5" />
            <span>
              Mở <strong>ứng dụng ngân hàng</strong> (VCB, MB, Techcombank,
              BIDV, MoMo...) để quét mã — không dùng Camera thường.
            </span>
          </div>

          <div className="divide-y divide-[#102B50]/10 rounded-xl border border-[#102B50]/10 bg-[#F4F7FB] px-3.5">
            {bankName && (
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#102B50]/70">Ngân hàng</span>
                <strong className="text-[#07172B]">{bankName}</strong>
              </div>
            )}

            {accountNumber && (
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#102B50]/70">Số tài khoản</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-sm text-[#07172B]">
                    {accountNumber}
                  </strong>
                  <CopyButton value={accountNumber} label="số tài khoản" />
                </div>
              </div>
            )}

            {accountName && (
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#102B50]/70">Chủ tài khoản</span>
                <strong className="text-[#07172B]">{accountName}</strong>
              </div>
            )}

            {bankBranch && (
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#102B50]/70">Chi nhánh</span>
                <strong className="text-[#07172B]">{bankBranch}</strong>
              </div>
            )}

            {amountVnd > 0 && (
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#102B50]/70">Số tiền</span>
                <div className="flex items-center gap-2">
                  <strong className="text-sm text-[#102B50]">
                    {formatVND(amountVnd)}
                  </strong>
                  <CopyButton value={String(amountVnd)} label="số tiền" />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 py-2">
              <span className="text-[#102B50]/70">Nội dung CK</span>
              <div className="flex items-center gap-2">
                <strong className="font-mono text-[#07172B]">
                  {orderCode}
                </strong>
                <CopyButton value={orderCode} label="nội dung chuyển khoản" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
