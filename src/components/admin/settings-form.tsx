"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { adminUpdateSystemSettingsAction } from "@/lib/admin/actions";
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
      });
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <Card className="p-6 space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Cấu hình thông tin học viện
        </h2>
        <p className="text-xs text-[#102B50]/70">
          Không lưu trữ hoặc chỉnh sửa secret keys API tại đây.
        </p>
      </div>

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

      <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold mb-1">Tên học viện</label>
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
          <label className="block text-xs font-semibold mb-1">Email liên hệ</label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Email hỗ trợ</label>
          <input
            type="email"
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Số điện thoại</label>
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
      </form>
    </Card>
  );
}
