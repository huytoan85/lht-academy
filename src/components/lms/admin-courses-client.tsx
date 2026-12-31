"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  FolderPlus,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createCategoryAction,
  createCourseAction,
  deleteCourseAction,
  updateCourseStatusAction,
} from "@/lib/lms/actions";
import {
  getCourseStatusLabel,
  getLevelLabel,
  slugifyVietnamese,
  type CourseCategory,
  type CourseRecord,
} from "@/lib/lms/types";
import { formatVND } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface InstructorOption {
  id: string;
  full_name: string;
  email: string;
}

interface AdminCoursesClientProps {
  courses: CourseRecord[];
  categories: CourseCategory[];
  instructors: InstructorOption[];
  isAdmin: boolean;
  enrollmentCounts?: Record<string, number>;
  courseRevenues?: Record<string, number>;
}

export function AdminCoursesClient({
  courses,
  categories,
  instructors,
  isAdmin,
  enrollmentCounts = {},
  courseRevenues = {},
}: AdminCoursesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [showCreateCat, setShowCreateCat] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [instructorId, setInstructorId] = useState(instructors[0]?.id ?? "");
  const [level, setLevel] = useState<"basic" | "intermediate" | "advanced">("basic");
  const [courseType, setCourseType] = useState<"free" | "paid">("free");
  const [priceVnd, setPriceVnd] = useState(0);

  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  function handleTitleChange(val: string) {
    setTitle(val);
    setSlug(slugifyVietnamese(val));
  }

  function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createCourseAction({
        title,
        slug,
        shortDescription: shortDesc,
        description: shortDesc,
        categoryId: categoryId || "",
        instructorId: instructorId || "",
        level,
        durationMinutes: 0,
        priceVnd: courseType === "free" ? 0 : priceVnd,
        salePriceVnd: null,
        status: "draft",
        courseType,
      });
      setFeedback(res);
      if (res.ok && res.courseId) {
        setShowCreateCourse(false);
        router.push(`/admin/courses/${res.courseId}`);
        router.refresh();
      }
    });
  }

  function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createCategoryAction({ name: catName, description: catDesc });
      setFeedback(res);
      if (res.ok) {
        setCatName("");
        setCatDesc("");
        setShowCreateCat(false);
        router.refresh();
      }
    });
  }

  function handleStatusChange(
    courseId: string,
    status: "draft" | "published" | "archived"
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateCourseStatusAction(courseId, status);
      setFeedback(res);
      router.refresh();
    });
  }

  function handleDeleteCourse(courseId: string, courseTitle: string) {
    if (!confirm(`Bạn có chắc muốn xóa khóa học "${courseTitle}"?`)) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteCourseAction(courseId);
      setFeedback(res);
      router.refresh();
    });
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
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

      {isAdmin && (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowCreateCourse((p) => !p)}
          >
            <Plus className="h-4 w-4" />
            Tạo khóa học mới
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowCreateCat((p) => !p)}
          >
            <FolderPlus className="h-4 w-4" />
            Thêm danh mục
          </Button>
        </div>
      )}

      {/* Create Category Form */}
      {isAdmin && showCreateCat && (
        <Card className="p-6">
          <h3 className="text-base font-extrabold text-[#07172B]">
            Thêm danh mục đào tạo mới
          </h3>
          <form onSubmit={handleCreateCategory} className="mt-4 grid gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Tên danh mục"
              className="h-10 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Mô tả ngắn (không bắt buộc)"
              className="h-10 rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
            <Button type="submit" variant="secondary" disabled={isPending}>
              Lưu danh mục
            </Button>
          </form>
        </Card>
      )}

      {/* Create Course Form */}
      {isAdmin && showCreateCourse && (
        <Card className="p-6">
          <h3 className="text-lg font-extrabold text-[#07172B]">
            Khởi tạo khóa học mới
          </h3>
          <form onSubmit={handleCreateCourse} className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Tên khóa học *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Ví dụ: ChatGPT Thực Chiến Cho Doanh Nghiệp"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Slug SEO *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Mô tả ngắn
              </label>
              <input
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="Tóm tắt giá trị cốt lõi của khóa học"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Danh mục</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Giảng viên phụ trách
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

            <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Giá bán (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={priceVnd}
                    onChange={(e) => setPriceVnd(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreateCourse(false)}
              >
                Hủy
              </Button>
              <Button type="submit" variant="secondary" disabled={isPending}>
                {isPending ? "Đang tạo..." : "Tạo & Mở Studio bài giảng"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Courses List */}
      <div className="overflow-x-auto rounded-2xl border border-[#102B50]/10 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-[#102B50]/10 bg-[#F4F7FB] text-xs font-bold uppercase tracking-wider text-[#102B50]/70">
            <tr>
              <th className="px-5 py-3.5">Khóa học</th>
              <th className="px-5 py-3.5">Danh mục / Trình độ</th>
              <th className="px-5 py-3.5">Học phí</th>
              <th className="px-5 py-3.5">Học viên / Doanh thu</th>
              <th className="px-5 py-3.5">Trạng thái</th>
              <th className="px-5 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#102B50]/10">
            {courses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-[#102B50]/65">
                  Chưa có khóa học nào trong hệ thống.
                </td>
              </tr>
            ) : (
              courses.map((course) => (
                <tr key={course.id} className="hover:bg-[#F4F7FB]/50">
                  <td className="px-5 py-4">
                    <p className="font-bold text-[#07172B]">{course.title}</p>
                    <p className="text-xs text-[#102B50]/60">/{course.slug}</p>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <p className="font-semibold text-[#102B50]">
                      {course.category_id
                        ? categoryMap.get(course.category_id) ?? "—"
                        : "—"}
                    </p>
                    <p className="text-[#102B50]/65">
                      {getLevelLabel(course.level)}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs font-bold">
                    {course.course_type === "free" ? (
                      <Badge variant="success">Miễn phí</Badge>
                    ) : (
                      <span>{formatVND(course.sale_price_vnd ?? course.price_vnd)}</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <p className="font-semibold text-[#07172B]">
                      {enrollmentCounts[course.id] ?? 0} học viên
                    </p>
                    <p className="text-[#102B50]/65">
                      {formatVND(courseRevenues[course.id] ?? 0)}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Trạng thái ${course.title}`}
                      value={course.status}
                      disabled={isPending}
                      onChange={(e) =>
                        handleStatusChange(
                          course.id,
                          e.target.value as "draft" | "published" | "archived"
                        )
                      }
                      className="h-9 rounded-lg border border-[#102B50]/20 bg-white px-2.5 text-xs font-semibold"
                    >
                      <option value="draft">{getCourseStatusLabel("draft")}</option>
                      <option value="published">
                        {getCourseStatusLabel("published")}
                      </option>
                      <option value="archived">
                        {getCourseStatusLabel("archived")}
                      </option>
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/courses/${course.slug}`}
                        title="Xem trước khóa học"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#102B50]/15 text-[#102B50] hover:bg-[#F4F7FB]"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/admin/courses/${course.id}/content`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#43C8F5] px-2.5 text-xs font-bold text-[#07172B] hover:bg-[#5fd3f8]"
                      >
                        Video LMS
                      </Link>
                      <Link
                        href={`/admin/courses/${course.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#102B50] px-3 text-xs font-bold text-white hover:bg-[#173a6b]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Quản lý
                      </Link>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteCourse(course.id, course.title)
                          }
                          title="Xóa khóa học"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
