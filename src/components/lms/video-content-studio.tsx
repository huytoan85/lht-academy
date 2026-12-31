"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  GripVertical,
  Play,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import {
  createLessonAction,
  createSectionAction,
  deleteLessonAction,
  deleteSectionAction,
  reorderLessonsAction,
  reorderSectionsAction,
  updateLessonAction,
  updateSectionAction,
} from "@/lib/lms/actions";
import { parseVideoUrl } from "@/lib/lms/video-provider";
import type { CourseSection, LessonRecord, VideoProvider } from "@/lib/lms/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface VideoContentStudioProps {
  courseId: string;
  initialSections: CourseSection[];
  initialLessons: LessonRecord[];
}

export function VideoContentStudio({
  courseId,
  initialSections,
  initialLessons,
}: VideoContentStudioProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [sections, setSections] = useState<CourseSection[]>(initialSections);
  const [lessons, setLessons] = useState<LessonRecord[]>(initialLessons);

  // Add/Edit Module
  const [showAddModule, setShowAddModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionTitle, setEditingSectionTitle] = useState("");

  // Add/Edit Video Lesson
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDesc, setLessonDesc] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoProvider, setVideoProvider] = useState<VideoProvider>("youtube");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [showPreviewPlayer, setShowPreviewPlayer] = useState(false);

  // Drag states
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);

  const parsedPreview = useMemo(() => {
    if (!videoUrl.trim()) return null;
    return parseVideoUrl(videoUrl, videoProvider);
  }, [videoUrl, videoProvider]);

  function handleVideoUrlChange(val: string) {
    setVideoUrl(val);
    if (val.trim()) {
      const parsed = parseVideoUrl(val);
      if (parsed.isValid) {
        setVideoProvider(parsed.provider);
        if (parsed.thumbnailUrl && !thumbnailUrl) {
          setThumbnailUrl(parsed.thumbnailUrl);
        }
      }
    }
  }

  function openNewVideoForm(sectionId?: string) {
    const targetSec = sectionId || sections[0]?.id || null;
    if (!targetSec) {
      setFeedback({
        ok: false,
        message: "Vui lòng tạo ít nhất 1 Chủ đề trước khi thêm video bài giảng.",
      });
      return;
    }
    setActiveSectionId(targetSec);
    setEditingLessonId(null);
    setLessonTitle("");
    setLessonDesc("");
    setVideoUrl("");
    setVideoProvider("youtube");
    setThumbnailUrl("");
    setDurationMinutes(0);
    setIsPublished(true);
    setIsPreview(false);
    setShowPreviewPlayer(false);
  }

  function openEditVideoForm(lesson: LessonRecord) {
    setActiveSectionId(lesson.section_id);
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description ?? "");
    setVideoUrl(lesson.video_url || lesson.video_playback_id || "");
    setVideoProvider(lesson.video_provider ?? "youtube");
    setThumbnailUrl(lesson.thumbnail_url ?? "");
    setDurationMinutes(Math.round((lesson.duration_seconds || 0) / 60));
    setIsPublished(lesson.is_published);
    setIsPreview(lesson.is_preview);
    setShowPreviewPlayer(false);
  }

  function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await createSectionAction({
        courseId,
        title: newModuleTitle,
      });
      setFeedback(res);
      if (res.ok) {
        setNewModuleTitle("");
        setShowAddModule(false);
        router.refresh();
      }
    });
  }

  function handleRenameModule(sectionId: string) {
    if (!editingSectionTitle.trim()) return;
    startTransition(async () => {
      const res = await updateSectionAction(
        courseId,
        sectionId,
        editingSectionTitle
      );
      setFeedback(res);
      setEditingSectionId(null);
      router.refresh();
    });
  }

  function handleDeleteModule(sectionId: string, title: string) {
    if (
      !confirm(
        `Xác nhận xóa chủ đề "${title}" và toàn bộ video bài giảng bên trong?`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteSectionAction(courseId, sectionId);
      setFeedback(res);
      router.refresh();
    });
  }

  function handleSaveVideoLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSectionId) return;
    setFeedback(null);

    const payload = {
      courseId,
      sectionId: activeSectionId,
      title: lessonTitle,
      description: lessonDesc,
      lessonType: "video" as const,
      videoProvider,
      videoUrl,
      thumbnailUrl,
      durationSeconds: Math.max(0, durationMinutes * 60),
      isPublished,
      isPreview,
      requirePreviousComplete: false,
    };

    startTransition(async () => {
      const res = editingLessonId
        ? await updateLessonAction(editingLessonId, payload)
        : await createLessonAction(payload);
      setFeedback(res);
      if (res.ok) {
        setActiveSectionId(null);
        setEditingLessonId(null);
        router.refresh();
      }
    });
  }

  function handleTogglePublish(lesson: LessonRecord) {
    startTransition(async () => {
      const res = await updateLessonAction(lesson.id, {
        courseId,
        sectionId: lesson.section_id,
        title: lesson.title,
        description: lesson.description ?? "",
        lessonType: lesson.lesson_type,
        videoProvider: lesson.video_provider,
        videoUrl: lesson.video_url || lesson.video_playback_id || "",
        thumbnailUrl: lesson.thumbnail_url ?? "",
        durationSeconds: lesson.duration_seconds,
        isPublished: !lesson.is_published,
        isPreview: lesson.is_preview,
        requirePreviousComplete: lesson.require_previous_complete,
      });
      setFeedback(res);
      router.refresh();
    });
  }

  function handleDeleteLesson(lessonId: string, title: string) {
    if (!confirm(`Xác nhận xóa video bài giảng "${title}"?`)) return;
    startTransition(async () => {
      const res = await deleteLessonAction(courseId, lessonId);
      setFeedback(res);
      router.refresh();
    });
  }

  function onSectionDrop(targetId: string) {
    if (!draggedSectionId || draggedSectionId === targetId) return;
    const fromIdx = sections.findIndex((s) => s.id === draggedSectionId);
    const toIdx = sections.findIndex((s) => s.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const updated = [...sections];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setSections(updated);
    setDraggedSectionId(null);

    startTransition(async () => {
      const res = await reorderSectionsAction(
        courseId,
        updated.map((s) => s.id)
      );
      setFeedback(res);
      router.refresh();
    });
  }

  function onLessonDrop(sectionId: string, targetLessonId: string) {
    if (!draggedLessonId || draggedLessonId === targetLessonId) return;
    const secLessons = lessons.filter((l) => l.section_id === sectionId);
    const fromIdx = secLessons.findIndex((l) => l.id === draggedLessonId);
    const toIdx = secLessons.findIndex((l) => l.id === targetLessonId);
    if (fromIdx < 0 || toIdx < 0) return;

    const reordered = [...secLessons];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const others = lessons.filter((l) => l.section_id !== sectionId);
    setLessons([...others, ...reordered]);
    setDraggedLessonId(null);

    startTransition(async () => {
      const res = await reorderLessonsAction(
        courseId,
        sectionId,
        reordered.map((l) => l.id)
      );
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowAddModule((p) => !p)}
          >
            <Plus className="h-4 w-4" />
            + THÊM CHỦ ĐỀ
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => openNewVideoForm()}
          >
            <Video className="h-4 w-4" />
            + THÊM VIDEO BÀI GIẢNG
          </Button>
        </div>

        <Link
          href={`/learn/${courseId}`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#102B50]/20 bg-white px-4 text-xs font-bold text-[#102B50] hover:bg-[#F4F7FB]"
        >
          <Eye className="h-4 w-4" />
          Xem trước giao diện học viên
        </Link>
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

      {/* Add Module Form */}
      {showAddModule && (
        <Card className="p-5">
          <form onSubmit={handleCreateModule} className="flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              placeholder="Tên chủ đề (VD: Chủ đề 01: Tổng quan về AI)"
              className="h-10 flex-1 min-w-[240px] rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
            />
            <Button type="submit" variant="secondary" disabled={isPending}>
              Lưu chủ đề
            </Button>
          </form>
        </Card>
      )}

      {/* Add / Edit Video Lesson Panel */}
      {activeSectionId && (
        <Card className="border-2 border-[#43C8F5]/50 p-6 space-y-5">
          <h3 className="text-base font-extrabold text-[#07172B]">
            {editingLessonId
              ? "Chỉnh sửa video bài giảng"
              : "Thêm video bài giảng mới"}
          </h3>

          <form
            onSubmit={handleSaveVideoLesson}
            className="grid gap-4 md:grid-cols-2"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">
                Chủ đề trực thuộc
              </label>
              <select
                value={activeSectionId}
                onChange={(e) => setActiveSectionId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Tên bài giảng *
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="VD: Phần 1: Giới thiệu AI"
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                URL Video (YouTube, YouTube Shorts hoặc Google Drive) *
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  required
                  value={videoUrl}
                  onChange={(e) => handleVideoUrlChange(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... hoặc https://drive.google.com/file/d/.../view"
                  className="h-10 flex-1 min-w-[260px] rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPreviewPlayer((p) => !p)}
                >
                  <Play className="h-4 w-4" />
                  {showPreviewPlayer ? "Ẩn xem thử" : "Kiểm tra video"}
                </Button>
              </div>
              {parsedPreview && (
                <p
                  className={`mt-1.5 text-xs ${
                    parsedPreview.isValid ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {parsedPreview.isValid
                    ? `Nhận diện nguồn: ${parsedPreview.provider.toUpperCase()} ${
                        parsedPreview.notice ? `— ${parsedPreview.notice}` : ""
                      }`
                    : parsedPreview.notice}
                </p>
              )}
            </div>

            {showPreviewPlayer && parsedPreview?.isValid && (
              <div className="md:col-span-2">
                <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-[#102B50]/20 bg-black">
                  {parsedPreview.mode === "iframe" ? (
                    <iframe
                      src={parsedPreview.embedUrl}
                      className="h-full w-full border-0"
                      allowFullScreen
                      title="Kiểm tra video"
                    />
                  ) : (
                    <video
                      src={parsedPreview.embedUrl}
                      controls
                      className="h-full w-full"
                    />
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">
                Thumbnail URL (tự động từ YouTube nếu để trống)
              </label>
              <input
                type="text"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Thời lượng (phút)
              </label>
              <input
                type="number"
                min={0}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Mô tả bài giảng
              </label>
              <textarea
                rows={2}
                value={lessonDesc}
                onChange={(e) => setLessonDesc(e.target.value)}
                className="w-full rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] p-3 text-sm"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap gap-6 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Xuất bản ngay
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPreview}
                  onChange={(e) => setIsPreview(e.target.checked)}
                />
                Cho phép xem thử miễn phí
              </label>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveSectionId(null)}
              >
                Hủy
              </Button>
              <Button type="submit" variant="secondary" disabled={isPending}>
                {isPending ? "Đang lưu..." : "Lưu toàn bộ thay đổi"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Modules & Video Lessons List (Drag & Drop) */}
      <div className="space-y-4">
        {sections.length === 0 ? (
          <Card className="p-10 text-center text-sm text-[#102B50]/65">
            Chưa có chủ đề nào. Bấm <strong>+ THÊM CHỦ ĐỀ</strong> để bắt đầu
            xây dựng nội dung khóa học.
          </Card>
        ) : (
          sections.map((section) => {
            const secLessons = lessons.filter(
              (l) => l.section_id === section.id
            );
            return (
              <Card
                key={section.id}
                draggable
                onDragStart={() => setDraggedSectionId(section.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onSectionDrop(section.id)}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#102B50]/10 bg-[#F4F7FB] px-5 py-3.5">
                  <div className="flex items-center gap-2.5 flex-1">
                    <GripVertical className="h-4 w-4 text-[#102B50]/40 cursor-grab" />
                    {editingSectionId === section.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingSectionTitle}
                          onChange={(e) =>
                            setEditingSectionTitle(e.target.value)
                          }
                          className="h-8 rounded-lg border border-[#102B50]/20 bg-white px-2.5 text-xs font-bold"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => handleRenameModule(section.id)}
                        >
                          Lưu
                        </Button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-extrabold text-[#07172B]">
                        {section.title} ({secLessons.length} phần)
                      </h3>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openNewVideoForm(section.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm video
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSectionId(section.id);
                        setEditingSectionTitle(section.title);
                      }}
                      className="p-1.5 text-[#102B50]/70 hover:text-[#102B50] cursor-pointer"
                      title="Đổi tên chủ đề"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteModule(section.id, section.title)
                      }
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      title="Xóa chủ đề"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#102B50]/10">
                  {secLessons.length === 0 ? (
                    <p className="px-5 py-4 text-xs text-[#102B50]/55">
                      Chưa có video bài giảng nào trong chủ đề này.
                    </p>
                  ) : (
                    secLessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDraggedLessonId(lesson.id);
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.stopPropagation();
                          onLessonDrop(section.id, lesson.id);
                        }}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-[#F4F7FB]/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <GripVertical className="h-4 w-4 text-[#102B50]/35 cursor-grab" />
                          <span className="font-bold text-[#102B50]">
                            Phần {idx + 1}:
                          </span>
                          <span className="font-bold text-[#07172B]">
                            {lesson.title}
                          </span>
                          {lesson.video_provider && (
                            <Badge variant="cyan">
                              {lesson.video_provider.toUpperCase()}
                            </Badge>
                          )}
                          <Badge
                            variant={lesson.is_published ? "success" : "gold"}
                          >
                            {lesson.is_published ? "Xuất bản" : "Nháp"}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(lesson)}
                            title={
                              lesson.is_published
                                ? "Ẩn bài học"
                                : "Xuất bản bài học"
                            }
                            className="p-1.5 text-[#102B50]/70 hover:text-[#102B50] cursor-pointer"
                          >
                            {lesson.is_published ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditVideoForm(lesson)}
                            className="rounded-lg border border-[#102B50]/15 px-2.5 py-1 font-semibold text-[#102B50] hover:bg-[#F4F7FB] cursor-pointer"
                          >
                            Sửa link / bài
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteLesson(lesson.id, lesson.title)
                            }
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
