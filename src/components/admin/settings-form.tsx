"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Landmark, QrCode, Save } from "lucide-react";
import { adminUpdateSystemSettingsAction } from "@/lib/admin/actions";
import { VIETNAM_BANKS } from "@/lib/payments/vietqr-banks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface SystemSettingsRecord {
  academy_name: string;
  logo_url: string | null;
  contact_email: string;
  support_email: string;
  contact_phone: string;
  contact_address: string;
  learning_policy: string;
  refund_policy: string;
  payment_display_note: string;
  homepage_banner_text: string;
  bank_bin?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_name?: string | null;
  bank_branch?: string | null;
}

export function SettingsForm({ settings }: { settings: SystemSettingsRecord }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [academyName, setAcademyName] = useState(settings.academy_name);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url ?? "");
  const [contactEmail, setContactEmail] = useState(settings.contact_email);
  const [supportEmail, setSupportEmail] = useState(settings.support_email);
  const [contactPhone, setContactPhone] = useState(settings.contact_phone);
  const [contactAddress, setContactAddress] = useState(settings.contact_address);
  const [learningPolicy, setLearningPolicy] = useState(settings.learning_policy);
  const [refundPolicy, setRefundPolicy] = useState(settings.refund_policy);
  const [paymentDisplayNote, setPaymentDisplayNote] = useState(
    settings.payment_display_note
  );
  const [homepageBannerText, setHomepageBannerText] = useState(
    settings.homepage_banner_text
  );

  const [bankBin, setBankBin] = useState(settings.bank_bin ?? "");
  const [bankName, setBankName] = useState(settings.bank_name ?? "");
  const [bankAccountNumber, setBankAccountNumber] = useState(
    settings.bank_account_number ?? ""
  );
  const [bankAccountName, setBankAccountName] = useState(
    settings.bank_account_name ?? ""
  );
  const [bankBranch, setBankBranch] = useState(settings.bank_branch ?? "");

  const canPreviewQr = Boolean(
    bankBin.trim() && bankAccountNumber.trim() && bankAccountName.trim()
  );
  const previewQrUrl = canPreviewQr
    ? `/api/payments/vietqr?bin=${encodeURIComponent(bankBin.trim())}&account=${encodeURIComponent(bankAccountNumber.trim())}&amount=100000&info=${encodeURIComponent("LHT TEST")}`
    : null;

  function handleSelectBank(selectedBin: string) {
    setBankBin(selectedBin);
    const matched = VIETNAM_BANKS.find((b) => b.bin === selectedBin);
    if (matched) {
      setBankName(matched.shortName);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adminUpdateSystemSettingsAction({
        academyName,
        logoUrl,
        contactEmail,
        supportEmail,
        contactPhone,
        contactAddress,
        learningPolicy,
        refundPolicy,
        paymentDisplayNote,
        homepageBannerText,
        bankBin,
        bankName,
        bankAccountNumber,
        bankAccountName,
        bankBranch,
      });
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Bank & VietQR Settings Card */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Landmark className="h-5 w-5 text-[#43C8F5] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-lg font-extrabold text-[#07172B]">
                Tài khoản ngân hàng nhận chuyển khoản &amp; Mã QR (VietQR)
              </h2>
              <p className="text-xs text-[#102B50]/70">
                Thông tin này được dùng tự động để tạo mã VietQR khi học viên đăng
                ký và thanh toán khóa học hoặc gói thành viên.
              </p>
            </div>
          </div>
          <Button type="submit" variant="primary" disabled={isPending}>
            <Save className="h-4 w-4" />
            {isPending ? "Đang lưu..." : "Lưu tài khoản ngân hàng"}
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 md:grid-cols-2 lg:col-span-8">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Chọn ngân hàng (chuẩn VietQR)
              </label>
              <select
                value={
                  VIETNAM_BANKS.some((b) => b.bin === bankBin) ? bankBin : ""
                }
                onChange={(e) => handleSelectBank(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              >
                <option value="">-- Chọn ngân hàng --</option>
                {VIETNAM_BANKS.map((bank) => (
                  <option key={bank.bin} value={bank.bin}>
                    {bank.shortName} ({bank.bin}) — {bank.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Mã BIN ngân hàng (VietQR)
              </label>
              <input
                type="text"
                value={bankBin}
                onChange={(e) => setBankBin(e.target.value)}
                placeholder="Ví dụ: 970436"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Tên ngân hàng hiển thị
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Ví dụ: Vietcombank"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Số tài khoản nhận tiền
              </label>
              <input
                type="text"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="Ví dụ: 0123456789"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Tên chủ tài khoản (viết HOA không dấu)
              </label>
              <input
                type="text"
                value={bankAccountName}
                onChange={(e) =>
                  setBankAccountName(e.target.value.toUpperCase())
                }
                placeholder="Ví dụ: LE HUY TOAN"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Chi nhánh (không bắt buộc)
              </label>
              <input
                type="text"
                value={bankBranch}
                onChange={(e) => setBankBranch(e.target.value)}
                placeholder="Ví dụ: CN TP. Hồ Chí Minh"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#102B50]/15 bg-[#F4F7FB] p-4 text-center lg:col-span-4">
            {previewQrUrl ? (
              <>
                <img
                  src={previewQrUrl}
                  alt="Xem trước mã VietQR"
                  className="h-56 w-56 rounded-xl border border-[#102B50]/10 bg-white p-2 object-contain"
                />
                <p className="mt-2.5 text-xs font-semibold text-[#07172B]">
                  Xem trước mã VietQR (mẫu 100.000₫)
                </p>
                <p className="text-[11px] text-[#102B50]/75">
                  {bankName || `BIN ${bankBin}`} • {bankAccountNumber}
                </p>
                <p className="text-[11px] font-semibold text-[#07172B]">
                  {bankAccountName.trim().toUpperCase()}
                </p>
              </>
            ) : (
              <div className="space-y-2 py-6 text-[#102B50]/60">
                <QrCode className="mx-auto h-10 w-10 text-[#102B50]/35" />
                <p className="text-xs font-semibold text-[#07172B]">
                  Chưa đủ thông tin tạo QR
                </p>
                <p className="text-[11px]">
                  Chọn ngân hàng, nhập Số tài khoản và Tên chủ tài khoản để xem
                  trước mã QR thanh toán.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* General Academy Settings Card */}
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Cấu hình thông tin học viện
          </h2>
          <p className="text-xs text-[#102B50]/70">
            Không lưu trữ hoặc chỉnh sửa secret keys API tại đây.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Tên học viện
            </label>
            <input
              type="text"
              required
              value={academyName}
              onChange={(e) => setAcademyName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">URL Logo</label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Email liên hệ
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Email hỗ trợ
            </label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Số điện thoại
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
            <input
              type="text"
              value={contactAddress}
              onChange={(e) => setContactAddress(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Slogan / Banner hiển thị
            </label>
            <input
              type="text"
              value={homepageBannerText}
              onChange={(e) => setHomepageBannerText(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Chính sách học tập
            </label>
            <textarea
              rows={2}
              value={learningPolicy}
              onChange={(e) => setLearningPolicy(e.target.value)}
              className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Chính sách hoàn tiền
            </label>
            <textarea
              rows={2}
              value={refundPolicy}
              onChange={(e) => setRefundPolicy(e.target.value)}
              className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">
              Ghi chú hiển thị thanh toán
            </label>
            <textarea
              rows={2}
              value={paymentDisplayNote}
              onChange={(e) => setPaymentDisplayNote(e.target.value)}
              className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" variant="secondary" disabled={isPending}>
              <Save className="h-4 w-4" />
              {isPending ? "Đang lưu..." : "Lưu cấu hình hệ thống"}
            </Button>
          </div>
        </div>
      </Card>
    </form>
  );
}
