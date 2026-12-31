"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  assignInstructorAction,
  removeInstructorAction,
  updateCourseAction,
} from "@/lib/lms/actions";
import type { CourseCategory, CourseRecord } from "@/lib/lms/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface InstructorOption {
  id: string;
  full_name: string;
  email: string;
}

interface CourseEditorFormProps {
  course: CourseRecord;
  categories: CourseCategory[];
  instructors: InstructorOption[];
  assignedInstructorIds: string[];
  isAdmin: boolean;
}

export function CourseEditorForm({
  course,
  categories,
  instructors,
  assignedInstructorIds,
  isAdmin,
}: CourseEditorFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [title, setTitle] = useState(course.title);
  const [slug, setSlug] = useState(course.slug);
  const [shortDescription, setShortDescription] = useState(
    course.short_description
  );
  const [description, setDescription] = useState(course.description);
  const [thumbnailUrl, setThumbnailUrl] = useState(course.thumbnail_url ?? "");
  const [categoryId, setCategoryId] = useState(course.category_id ?? "");
  const [instructorId, setInstructorId] = useState(course.instructor_id ?? "");
  const [level, setLevel] = useState(course.level);
  const [durationMinutes, setDurationMinutes] = useState(
    course.duration_minutes
  );
  const [courseType, setCourseType] = useState(course.course_type);
  const [priceVnd, setPriceVnd] = useState(course.price_vnd);
  const [salePriceVnd, setSalePriceVnd] = useState<string>(
    course.sale_price_vnd !== null ? String(course.sale_price_vnd) : ""
  );
  const [status, setStatus] = useState(course.status);

  const [extraInstructorId, setExtraInstructorId] = useState(
    instructors[0]?.id ?? ""
  );

  async function handleThumbnailUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${course.id}/thumb-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("course-thumbnails")
        .upload(filePath, file, { upsert: true });

      if (error) {
        setFeedback({ ok: false, message: "Lỗi upload ảnh: " + error.message });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("course-thumbnails").getPublicUrl(filePath);
      setThumbnailUrl(publicUrl);
      setFeedback({
        ok: true,
        message: "Đã tải ảnh thumbnail lên. Bấm 'Lưu thông tin khóa học' để áp dụng.",
      });
    } finally {
      setUploadingThumb(false);
    }
  }

  function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await updateCourseAction(course.id, {
        title,
        slug,
        shortDescription,
        description,
        thumbnailUrl,
        categoryId,
        instructorId,
        level,
        durationMinutes,
        courseType,
        priceVnd: courseType === "free" ? 0 : priceVnd,
        salePriceVnd:
          courseType === "free" || salePriceVnd === ""
            ? null
            : Number(salePriceVnd),
        status,
      });
      setFeedback(res);
      router.refresh();
    });
  }

  function handleAssignExtraInstructor() {
    if (!extraInstructorId) return;
    startTransition(async () => {
      const res = await assignInstructorAction(course.id, extraInstructorId);
      setFeedback(res);
      router.refresh();
    });
  }

  function handleRemoveExtraInstructor(id: string) {
    startTransition(async () => {
      const res = await removeInstructorAction(course.id, id);
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <Card className="p-6 space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-[#07172B]">
          Thông tin khóa học
        </h2>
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

      <form onSubmit={handleSaveCourse} className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold mb-1">Tên khóa học</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Slug SEO</label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold mb-1">Mô tả ngắn</label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold mb-1">
            Mô tả chi tiết
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
          />
        </div>

        <div className="md:col-span-2 flex flex-wrap items-center gap-4">
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt="Thumbnail"
              className="h-20 w-32 rounded-xl object-cover border border-[#102B50]/15"
            />
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-4 py-2 text-xs font-semibold text-[#102B50] hover:bg-white">
            <Upload className="h-4 w-4" />
            {uploadingThumb ? "Đang tải ảnh..." : "Upload ảnh thumbnail"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleThumbnailUpload}
              disabled={uploadingThumb}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Danh mục</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          >
            <option value="">— Chọn danh mục —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Trình độ</label>
          <select
            value={level}
            onChange={(e) =>
              setLevel(e.target.value as "basic" | "intermediate" | "advanced")
            }
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          >
            <option value="basic">Cơ bản</option>
            <option value="intermediate">Trung cấp</option>
            <option value="advanced">Nâng cao</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Thời lượng tổng (phút)
          </label>
          <input
            type="number"
            min={0}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Trạng thái</label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "draft" | "published" | "archived")
            }
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          >
            <option value="draft">Bản nháp (Draft)</option>
            <option value="published">Đã xuất bản (Published)</option>
            <option value="archived">Lưu trữ (Archived)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Loại khóa học
          </label>
          <select
            value={courseType}
            onChange={(e) =>
              setCourseType(e.target.value as "free" | "paid")
            }
            className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
          >
            <option value="free">Miễn phí (Free)</option>
            <option value="paid">Trả phí (Paid)</option>
          </select>
        </div>

        {courseType === "paid" && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Giá gốc (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                value={priceVnd}
                onChange={(e) => setPriceVnd(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Giá ưu đãi (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                value={salePriceVnd}
                onChange={(e) => setSalePriceVnd(e.target.value)}
                placeholder="Tùy chọn"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>
          </div>
        )}

        {isAdmin && (
          <div>
            <label className="block text-xs font-semibold mb-1">
              Giảng viên chính
            </label>
            <select
              value={instructorId}
              onChange={(e) => setInstructorId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            >
              {instructors.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.full_name || i.email}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="md:col-span-2 pt-2">
          <Button type="submit" variant="secondary" disabled={isPending}>
            {isPending ? "Đang lưu..." : "Lưu thông tin khóa học"}
          </Button>
        </div>
      </form>

      {/* Extra Assigned Instructors (ADMIN only) */}
      {isAdmin && (
        <div className="border-t border-[#102B50]/10 pt-5 space-y-3">
          <h3 className="text-sm font-bold text-[#07172B]">
            Phân công thêm giảng viên đồng quản lý
          </h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={extraInstructorId}
              onChange={(e) => setExtraInstructorId(e.target.value)}
              className="h-9 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-xs"
            >
              {instructors.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.full_name || i.email}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAssignExtraInstructor}
              disabled={isPending}
            >
              Phân công
            </Button>
          </div>

          {assignedInstructorIds.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {assignedInstructorIds.map((id) => {
                const inst = instructors.find((i) => i.id === id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4F7FB] px-3 py-1 text-xs font-semibold text-[#102B50]"
                  >
                    {inst?.full_name || inst?.email || id}
                    <button
                      type="button"
                      onClick={() => handleRemoveExtraInstructor(id)}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
