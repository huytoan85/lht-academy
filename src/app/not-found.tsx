import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-extrabold tracking-widest text-[#43C8F5]">
        404 — KHÔNG TÌM THẤY TRANG
      </p>
      <h1 className="mt-3 text-3xl font-extrabold text-[#07172B]">
        Trang bạn tìm kiếm không tồn tại
      </h1>
      <p className="mt-2 text-sm text-[#102B50]/75">
        Đường dẫn có thể đã thay đổi hoặc khóa học đang được cập nhật.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl bg-[#102B50] px-5 text-sm font-semibold text-white hover:bg-[#173a6b]"
        >
          Về Trang chủ
        </Link>
        <Link
          href="/khoa-hoc"
          className="inline-flex h-11 items-center rounded-xl border border-[#102B50]/20 bg-white px-5 text-sm font-semibold text-[#102B50] hover:bg-[#F4F7FB]"
        >
          Xem khóa học
        </Link>
      </div>
    </div>
  );
}
