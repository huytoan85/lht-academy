export type AcademySlug =
  | "ai-academy"
  | "media-academy"
  | "finance-academy"
  | "insurance-academy";

export interface AcademyInfo {
  code: string;
  slug: AcademySlug;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  accentColor: string;
  topics: string[];
  targetAudience: string[];
  outcomes: string[];
}

export const ACADEMIES: AcademyInfo[] = [
  {
    code: "01",
    slug: "ai-academy",
    name: "AI ACADEMY",
    englishName: "Applied Artificial Intelligence",
    tagline: "Làm chủ AI thực chiến & tự động hóa quy trình làm việc",
    description:
      "Chương trình đào tạo ứng dụng trí tuệ nhân tạo từ nền tảng đến xây dựng AI Agent và hệ thống trợ lý AI chuyên biệt cho cá nhân và doanh nghiệp.",
    accentColor: "#43C8F5",
    topics: [
      "ChatGPT thực chiến",
      "Google Gemini",
      "Google Workspace AI",
      "AI Agent",
      "Tự động hóa công việc",
      "AI dành cho doanh nghiệp",
      "Xây dựng trợ lý AI",
    ],
    targetAudience: [
      "Nhân viên văn phòng muốn tăng gấp 3 hiệu suất xử lý công việc",
      "Chủ doanh nghiệp muốn chuẩn hóa quy trình bằng AI & Automation",
      "Giảng viên và người làm đào tạo cần trợ lý AI soạn giáo án, tài liệu",
    ],
    outcomes: [
      "Thiết kế hệ thống Prompt chuẩn hóa cho từng phòng ban",
      "Triển khai trợ lý AI riêng kết hợp Google Workspace & AI Agent",
      "Tự động hóa báo cáo, email, tổng hợp dữ liệu hàng ngày",
    ],
  },
  {
    code: "02",
    slug: "media-academy",
    name: "MEDIA ACADEMY",
    englishName: "AI Content & Digital Media",
    tagline: "Sản xuất nội dung đa nền tảng & xây dựng thương hiệu cá nhân",
    description:
      "Hệ thống hóa quy trình sáng tạo nội dung số bằng AI: từ lên ý tưởng, tạo hình ảnh, dựng video chuyên nghiệp đến chiến lược truyền thông đa kênh.",
    accentColor: "#D6B15E",
    topics: [
      "Sáng tạo nội dung bằng AI",
      "Tạo ảnh bằng AI",
      "Sản xuất video AI",
      "CapCut",
      "Xây dựng thương hiệu cá nhân",
      "Marketing và truyền thông",
    ],
    targetAudience: [
      "Nhà sáng tạo nội dung muốn sản xuất video nhanh, đồng bộ hình ảnh",
      "Chuyên viên Marketing cần tối ưu chi phí sản xuất media",
      "Chủ doanh nghiệp & chuyên gia muốn xây dựng thương hiệu cá nhân bài bản",
    ],
    outcomes: [
      "Xây dựng bộ nhận diện hình ảnh và tuyến nội dung nhất quán",
      "Thành thạo quy trình dựng video ngắn & dài với AI + CapCut",
      "Tăng trưởng tiếp cận tự nhiên trên TikTok, Reels, YouTube và Facebook",
    ],
  },
  {
    code: "03",
    slug: "finance-academy",
    name: "FINANCE ACADEMY",
    englishName: "Personal Finance & Wealth Planning",
    tagline: "Quản trị dòng tiền thông minh & hoạch định tài chính bền vững",
    description:
      "Trang bị tư duy tài chính chuẩn mực, phương pháp quản lý thu nhập – chi tiêu, hoạch định mục tiêu tài chính và nền tảng đầu tư an toàn.",
    accentColor: "#43C8F5",
    topics: [
      "Tài chính cá nhân",
      "Quản lý thu nhập và chi tiêu",
      "Hoạch định tài chính",
      "Quản lý tài sản",
      "Kiến thức đầu tư cơ bản",
    ],
    targetAudience: [
      "Cá nhân và gia đình muốn kiểm soát dòng tiền và tích lũy bài bản",
      "Nhân viên văn phòng cần lộ trình tự do tài chính rõ ràng",
      "Chuyên viên tư vấn tài chính muốn chuẩn hóa khung hoạch định cho khách hàng",
    ],
    outcomes: [
      "Thiết lập bảng cân đối thu chi và quỹ dự phòng chuẩn mực",
      "Xây dựng kế hoạch tài chính trung và dài hạn theo từng giai đoạn cuộc đời",
      "Hiểu đúng về phân bổ tài sản và quản trị rủi ro đầu tư cơ bản",
    ],
  },
  {
    code: "04",
    slug: "insurance-academy",
    name: "INSURANCE ACADEMY",
    englishName: "Modern Insurance Advisory & AI",
    tagline: "Nâng tầm tư vấn bảo hiểm nhân thọ chuyên nghiệp & ứng dụng AI",
    description:
      "Đào tạo toàn diện từ kiến thức sản phẩm bảo hiểm nhân thọ, kỹ năng phân tích nhu cầu, xử lý từ chối đến ứng dụng AI trong chăm sóc khách hàng.",
    accentColor: "#D6B15E",
    topics: [
      "Kiến thức bảo hiểm nhân thọ",
      "Phân tích nhu cầu khách hàng",
      "Kỹ năng tư vấn",
      "Xử lý từ chối",
      "Chăm sóc khách hàng",
      "Ứng dụng AI trong kinh doanh bảo hiểm",
    ],
    targetAudience: [
      "Tư vấn viên bảo hiểm muốn chuyển mình thành chuyên gia hoạch định bảo vệ",
      "Quản lý đội ngũ kinh doanh bảo hiểm cần chuẩn hóa quy trình đào tạo",
      "Người mới bước vào ngành cần nền tảng tư vấn đạo đức và thực chiến",
    ],
    outcomes: [
      "Thực hành quy trình tư vấn 5 bước dựa trên nhu cầu thực tế của khách hàng",
      "Ứng dụng AI để tóm tắt hồ sơ, viết kịch bản tư vấn và chăm sóc sau bán",
      "Nâng cao tỷ lệ duy trì hợp đồng và giới thiệu khách hàng mới bền vững",
    ],
  },
];

export function getAcademyBySlug(slug: string): AcademyInfo | undefined {
  return ACADEMIES.find((academy) => academy.slug === slug);
}
