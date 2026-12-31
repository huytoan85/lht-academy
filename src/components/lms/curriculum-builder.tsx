"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
import {
  getLessonTypeLabel,
  type CourseSection,
  type LessonRecord,
  type LessonType,
  type VideoProvider,
} from "@/lib/lms/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CurriculumBuilderProps {
  courseId: string;
  initialSections: CourseSection[];
  initialLessons: LessonRecord[];
}

export function CurriculumBuilder({
  courseId,
  initialSections,
  initialLessons,
}: CurriculumBuilderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [sections, setSections] = useState<CourseSection[]>(initialSections);
  const [lessons, setLessons] = useState<LessonRecord[]>(initialLessons);

  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionTitle, setEditingSectionTitle] = useState("");

  // Lesson modal/panel state
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDesc, setLessonDesc] = useState("");
  const [lessonType, setLessonType] = useState<LessonType>("video");
  const [contentHtml, setContentHtml] = useState("");
  const [videoProvider, setVideoProvider] = useState<VideoProvider>("mux");
  const [videoAssetId, setVideoAssetId] = useState("");
  const [videoPlaybackId, setVideoPlaybackId] = useState("");
  const [attachmentPath, setAttachmentPath] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isPreview, setIsPreview] = useState(false);
  const [requirePrev, setRequirePrev] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Drag states
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);

  function openNewLessonForm(sectionId: string) {
    setActiveSectionId(sectionId);
    setEditingLessonId(null);
    setLessonTitle("");
    setLessonDesc("");
    setLessonType("video");
    setContentHtml("");
    setVideoProvider("mux");
    setVideoAssetId("");
    setVideoPlaybackId("");
    setAttachmentPath("");
    setAttachmentName("");
    setExternalUrl("");
    setDurationSeconds(0);
    setIsPreview(false);
    setRequirePrev(false);
    setIsPublished(true);
  }

  function openEditLessonForm(lesson: LessonRecord) {
    setActiveSectionId(lesson.section_id);
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description ?? "");
    setLessonType(lesson.lesson_type);
    setContentHtml(lesson.content_html ?? "");
    setVideoProvider(lesson.video_provider ?? "mux");
    setVideoAssetId(lesson.video_asset_id ?? "");
    setVideoPlaybackId(lesson.video_playback_id ?? "");
    setAttachmentPath(lesson.attachment_path ?? "");
    setAttachmentName(lesson.attachment_name ?? "");
    setExternalUrl(lesson.external_url ?? "");
    setDurationSeconds(lesson.duration_seconds);
    setIsPreview(lesson.is_preview);
    setRequirePrev(lesson.require_previous_complete);
    setIsPublished(lesson.is_published);
  }

  function handleAddSection(e: React.FormEvent) {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await createSectionAction({
        courseId,
        title: newSectionTitle,
      });
      setFeedback(res);
      if (res.ok) {
        setNewSectionTitle("");
        router.refresh();
      }
    });
  }

  function handleRenameSection(sectionId: string) {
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

  function handleDeleteSection(sectionId: string) {
    if (!confirm("Xóa chương này sẽ xóa toàn bộ bài học bên trong. Tiếp tục?")) {
      return;
    }
    startTransition(async () => {
      const res = await deleteSectionAction(courseId, sectionId);
      setFeedback(res);
      router.refresh();
    });
  }

  async function handleMaterialUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${courseId}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage
        .from("course-materials")
        .upload(path, file, { upsert: true });

      if (error) {
        setFeedback({ ok: false, message: "Lỗi tải tài liệu: " + error.message });
        return;
      }

      setAttachmentPath(path);
      setAttachmentName(file.name);
      setFeedback({ ok: true, message: `Đã tải lên tài liệu: ${file.name}` });
    } finally {
      setUploadingFile(false);
    }
  }

  function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSectionId) return;
    setFeedback(null);

    const payload = {
      courseId,
      sectionId: activeSectionId,
      title: lessonTitle,
      description: lessonDesc,
      lessonType,
      contentHtml,
      videoProvider: lessonType === "video" ? videoProvider : null,
      videoAssetId: lessonType === "video" ? videoAssetId : "",
      videoPlaybackId: lessonType === "video" ? videoPlaybackId : "",
      attachmentPath,
      attachmentName,
      externalUrl,
      durationSeconds,
      isPreview,
      requirePreviousComplete: requirePrev,
      isPublished,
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

  function handleDeleteLesson(lessonId: string) {
    if (!confirm("Xóa bài học này?")) return;
    startTransition(async () => {
      const res = await deleteLessonAction(courseId, lessonId);
      setFeedback(res);
      router.refresh();
    });
  }

  // Drag-and-Drop handlers for Sections
  function onSectionDrop(targetSectionId: string) {
    if (!draggedSectionId || draggedSectionId === targetSectionId) return;
    const fromIdx = sections.findIndex((s) => s.id === draggedSectionId);
    const toIdx = sections.findIndex((s) => s.id === targetSectionId);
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

  // Drag-and-Drop handlers for Lessons within same section
  function onLessonDrop(sectionId: string, targetLessonId: string) {
    if (!draggedLessonId || draggedLessonId === targetLessonId) return;
    const secLessons = lessons.filter((l) => l.section_id === sectionId);
    const fromIdx = secLessons.findIndex((l) => l.id === draggedLessonId);
    const toIdx = secLessons.findIndex((l) => l.id === targetLessonId);
    if (fromIdx < 0 || toIdx < 0) return;

    const reordered = [...secLessons];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const otherLessons = lessons.filter((l) => l.section_id !== sectionId);
    setLessons([...otherLessons, ...reordered]);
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
    <Card className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#07172B]">
            Chương &amp; Bài học (Kéo thả để sắp xếp)
          </h2>
          <p className="text-xs text-[#102B50]/70">
            Hỗ trợ Video, Văn bản HTML, PDF, Slide, Tài liệu, Bài tập và Link
            tài nguyên.
          </p>
        </div>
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

      {/* Add Section */}
      <form onSubmit={handleAddSection} className="flex flex-wrap gap-3">
        <input
          type="text"
          required
          value={newSectionTitle}
          onChange={(e) => setNewSectionTitle(e.target.value)}
          placeholder="Tên chương mới (VD: Chương 1: Tư duy nền tảng)"
          className="h-10 flex-1 min-w-[240px] rounded-xl border border-[#102B50]/20 bg-[#F4F7FB] px-3 text-sm"
        />
        <Button type="submit" variant="primary" disabled={isPending}>
          <Plus className="h-4 w-4" />
          Thêm chương
        </Button>
      </form>

      {/* Sections List */}
      <div className="space-y-4">
        {sections.map((section) => {
          const secLessons = lessons.filter((l) => l.section_id === section.id);
          return (
            <div
              key={section.id}
              draggable
              onDragStart={() => setDraggedSectionId(section.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onSectionDrop(section.id)}
              className="rounded-2xl border border-[#102B50]/15 bg-[#F4F7FB]/50 overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4F7FB] px-4 py-3 border-b border-[#102B50]/10">
                <div className="flex items-center gap-2.5 flex-1">
                  <GripVertical className="h-4 w-4 text-[#102B50]/40 cursor-grab" />
                  {editingSectionId === section.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingSectionTitle}
                        onChange={(e) => setEditingSectionTitle(e.target.value)}
                        className="h-8 rounded-lg border border-[#102B50]/20 bg-white px-2.5 text-sm"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleRenameSection(section.id)}
                      >
                        Lưu
                      </Button>
                    </div>
                  ) : (
                    <h3 className="text-sm font-extrabold text-[#07172B]">
                      {section.title}
                    </h3>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openNewLessonForm(section.id)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm bài học
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSectionId(section.id);
                      setEditingSectionTitle(section.title);
                    }}
                    className="p-1.5 text-[#102B50]/70 hover:text-[#102B50] cursor-pointer"
                    title="Đổi tên chương"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSection(section.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    title="Xóa chương"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Lessons in Section */}
              <div className="divide-y divide-[#102B50]/10 bg-white">
                {secLessons.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-[#102B50]/55">
                    Chưa có bài học nào trong chương này.
                  </p>
                ) : (
                  secLessons.map((lesson) => (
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
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#F4F7FB]/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <GripVertical className="h-4 w-4 text-[#102B50]/35 cursor-grab" />
                        <span className="font-bold text-[#07172B]">
                          {lesson.title}
                        </span>
                        <Badge variant="neutral">
                          {getLessonTypeLabel(lesson.lesson_type)}
                        </Badge>
                        {lesson.is_preview && (
                          <Badge variant="cyan">Học thử</Badge>
                        )}
                        {!lesson.is_published && (
                          <Badge variant="gold">Ẩn (Nháp)</Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditLessonForm(lesson)}
                          className="rounded-lg border border-[#102B50]/15 px-2.5 py-1 font-semibold text-[#102B50] hover:bg-[#F4F7FB] cursor-pointer"
                        >
                          Sửa bài
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLesson(lesson.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lesson Editor Form */}
      {activeSectionId && (
        <div className="rounded-2xl border-2 border-[#43C8F5]/50 bg-[#F4F7FB] p-6 space-y-4">
          <h3 className="text-base font-extrabold text-[#07172B]">
            {editingLessonId ? "Chỉnh sửa bài học" : "Thêm bài học mới"}
          </h3>

          <form onSubmit={handleSaveLesson} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Tiêu đề bài học *
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Loại bài học
              </label>
              <select
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value as LessonType)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
              >
                <option value="video">Video bài giảng</option>
                <option value="text">Văn bản / HTML</option>
                <option value="pdf">Tài liệu PDF</option>
                <option value="slide">Slide trình chiếu</option>
                <option value="attachment">Tài liệu đính kèm</option>
                <option value="assignment">Bài tập thực hành</option>
                <option value="external_link">Link tài nguyên ngoài</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Mô tả bài học
              </label>
              <input
                type="text"
                value={lessonDesc}
                onChange={(e) => setLessonDesc(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
              />
            </div>

            {lessonType === "video" && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nhà cung cấp Video
                  </label>
                  <select
                    value={videoProvider}
                    onChange={(e) =>
                      setVideoProvider(e.target.value as VideoProvider)
                    }
                    className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
                  >
                    <option value="mux">Mux</option>
                    <option value="bunny_stream">Bunny Stream</option>
                    <option value="cloudflare_stream">Cloudflare Stream</option>
                    <option value="direct">Direct MP4/HLS URL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Video Playback ID hoặc Stream URL
                  </label>
                  <input
                    type="text"
                    value={videoPlaybackId}
                    onChange={(e) => setVideoPlaybackId(e.target.value)}
                    placeholder="Playback ID (Mux/Bunny/CF) hoặc URL .mp4/.m3u8"
                    className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">
                Thời lượng (giây)
              </label>
              <input
                type="number"
                min={0}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Liên kết tài nguyên ngoài (nếu có)
              </label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-[#102B50]/20 bg-white px-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Nội dung bài giảng / Bài tập (HTML an toàn)
              </label>
              <textarea
                rows={4}
                value={contentHtml}
                onChange={(e) => setContentHtml(e.target.value)}
                placeholder="<p>Nội dung chi tiết bài học...</p>"
                className="w-full rounded-xl border border-[#102B50]/20 bg-white p-3 text-sm"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#102B50]/20 bg-white px-4 py-2 text-xs font-semibold text-[#102B50]">
                <Upload className="h-4 w-4" />
                {uploadingFile
                  ? "Đang tải..."
                  : "Upload PDF / Slide / Tài liệu"}
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.docx,.zip"
                  onChange={handleMaterialUpload}
                  disabled={uploadingFile}
                  className="hidden"
                />
              </label>
              {attachmentName && (
                <span className="text-xs font-semibold text-emerald-700">
                  Đã đính kèm: {attachmentName}
                </span>
              )}
            </div>

            <div className="md:col-span-2 flex flex-wrap gap-6 pt-2 text-xs font-semibold text-[#07172B]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Xuất bản bài học
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPreview}
                  onChange={(e) => setIsPreview(e.target.checked)}
                />
                Cho phép xem thử miễn phí
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePrev}
                  onChange={(e) => setRequirePrev(e.target.checked)}
                />
                Yêu cầu hoàn thành bài trước
              </label>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveSectionId(null)}
              >
                Hủy
              </Button>
              <Button type="submit" variant="secondary" disabled={isPending}>
                {isPending ? "Đang lưu..." : "Lưu bài học"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Card>
  );
}
