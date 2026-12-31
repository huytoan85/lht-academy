import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseDateRangeParams } from "@/lib/admin/date-range";

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  // Neutralize CSV formula injection (=, +, -, @)
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  // Add UTF-8 BOM for Vietnamese Excel compatibility
  return "\uFEFF" + lines.join("\r\n");
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin" || profile.status !== "active") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get("type") || "orders";
  const range = parseDateRangeParams({
    range: url.searchParams.get("range") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });

  let csv = "";
  let filename = `toan-le-academy-${type}.csv`;

  if (type === "students") {
    const { data: students } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, status, created_at")
      .eq("role", "student")
      .order("created_at", { ascending: false });

    csv = toCsv(
      ["ID", "Họ và tên", "Email", "Số điện thoại", "Trạng thái", "Ngày tạo"],
      (students ?? []).map((s) => [
        s.id,
        s.full_name,
        s.email,
        s.phone ?? "",
        s.status,
        s.created_at,
      ])
    );
    filename = "hoc-vien.csv";
  } else if (type === "orders" || type === "revenue") {
    let query = supabase
      .from("orders")
      .select(
        "order_code, buyer_name, buyer_email, order_type, subtotal_vnd, discount_vnd, total_vnd, payment_method, status, created_at, paid_at, order_items(item_name)"
      )
      .gte("created_at", range.startIso)
      .lte("created_at", range.endIso)
      .order("created_at", { ascending: false });

    if (type === "revenue") {
      query = query.eq("status", "paid");
    }

    const { data: orders } = await query;
    csv = toCsv(
      [
        "Mã đơn hàng",
        "Người mua",
        "Email",
        "Loại",
        "Sản phẩm",
        "Giá gốc (VND)",
        "Giảm giá (VND)",
        "Tổng tiền (VND)",
        "Phương thức",
        "Trạng thái",
        "Ngày tạo",
        "Ngày thanh toán",
      ],
      (orders ?? []).map((o) => {
        const items = (o.order_items ?? []) as { item_name: string }[];
        return [
          o.order_code,
          o.buyer_name,
          o.buyer_email,
          o.order_type,
          items.map((i) => i.item_name).join("; "),
          o.subtotal_vnd,
          o.discount_vnd,
          o.total_vnd,
          o.payment_method,
          o.status,
          o.created_at,
          o.paid_at ?? "",
        ];
      })
    );
    filename = type === "revenue" ? "bao-cao-doanh-thu.csv" : "don-hang.csv";
  } else if (type === "learning") {
    const [{ data: enrollments }, { data: courses }, { data: profiles }, { data: progress }] =
      await Promise.all([
        supabase
          .from("enrollments")
          .select("user_id, course_id, source, status, enrolled_at"),
        supabase.from("courses").select("id, title"),
        supabase.from("profiles").select("id, full_name, email"),
        supabase
          .from("lesson_progress")
          .select("user_id, course_id, is_completed"),
      ]);

    const courseMap = new Map((courses ?? []).map((c) => [c.id, c.title]));
    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

    csv = toCsv(
      [
        "Học viên",
        "Email",
        "Khóa học",
        "Nguồn",
        "Trạng thái",
        "Bài đã hoàn thành",
        "Ngày ghi danh",
      ],
      (enrollments ?? []).map((e) => {
        const p = profileMap.get(e.user_id);
        const done = (progress ?? []).filter(
          (pr) =>
            pr.user_id === e.user_id &&
            pr.course_id === e.course_id &&
            pr.is_completed
        ).length;
        return [
          p?.full_name ?? "",
          p?.email ?? e.user_id,
          courseMap.get(e.course_id) ?? e.course_id,
          e.source,
          e.status,
          done,
          e.enrolled_at,
        ];
      })
    );
    filename = "bao-cao-hoc-tap.csv";
  } else {
    return NextResponse.json({ error: "Invalid export type" }, { status: 400 });
  }

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
