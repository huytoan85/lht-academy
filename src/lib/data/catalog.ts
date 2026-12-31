import type { AcademySlug } from "./academies";

export type CourseLevel = "Cơ bản" | "Trung cấp" | "Nâng cao";
export type MembershipTier = "free" | "basic" | "premium";

export interface LessonPreview {
  id: string;
  title: string;
  durationMinutes: number;
  isPreview: boolean;
}

export interface CourseSectionPreview {
  id: string;
  title: string;
  lessons: LessonPreview[];
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  academySlug: AcademySlug;
  academyName: string;
  level: CourseLevel;
  requiredTier: MembershipTier;
  isFree: boolean;
  priceVnd: number;
  originalPriceVnd?: number;
  durationMinutes: number;
  lessonCount: number;
  isFeatured: boolean;
  isNewest: boolean;
  instructorName: string;
  outcomes: string[];
  sections: CourseSectionPreview[];
}

export interface MembershipPlanPreview {
  code: "FREE" | "BASIC" | "PREMIUM";
  name: string;
  priceVnd: number;
  billingLabel: string;
  description: string;
  highlighted?: boolean;
  features: string[];
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  academy: string;
  quote: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const INSTRUCTOR_PROFILE = {
  name: "Lê Huy Toàn",
  title: "Nhà sáng lập & Giảng viên chính tại LHT ACADEMY",
  tagline: "Đào tạo thực chiến về AI, Media, Tài chính cá nhân và Tư vấn Bảo hiểm hiện đại",
  summary:
    "Với kinh nghiệm đào tạo, tư vấn tài chính – bảo hiểm và triển khai ứng dụng AI vào vận hành thực tế, giảng viên Lê Huy Toàn tập trung vào phương pháp 'Học đúng cách – Làm chủ tương lai': biến kiến thức phức tạp thành quy trình từng bước dễ áp dụng ngay trong công việc.",
  highlights: [
    "Chuyên gia đào tạo ứng dụng AI & Tự động hóa cho cá nhân, đội nhóm và doanh nghiệp",
    "Kinh nghiệm thực chiến trong lĩnh vực Tài chính cá nhân & Tư vấn Bảo hiểm nhân thọ",
    "Xây dựng hệ thống đào tạo đa nền tảng kết hợp AI, Media và Kinh doanh số",
    "Phương châm giảng dạy: Không lý thuyết suông – Mọi bài học đều có mẫu biểu và bài tập thực hành",
  ],
};

/**
 * Dữ liệu khóa học khởi tạo (Seed Preview) cho Phase 1.
 * Từ Phase 2–3, dữ liệu sẽ được đồng bộ trực tiếp từ bảng `courses`, `course_sections`, `lessons` trên Supabase PostgreSQL.
 */
export const CATALOG_COURSES: CourseItem[] = [
  {
    id: "course-ai-01",
    slug: "chatgpt-gemini-thuc-chien-van-phong",
    title: "ChatGPT & Google Gemini Thực Chiến Cho Người Đi Làm",
    subtitle: "Làm chủ kỹ thuật viết Prompt và tăng 3x hiệu suất công việc hàng ngày",
    description:
      "Khóa học giúp nhân viên văn phòng, quản lý và giảng viên ứng dụng ChatGPT & Google Gemini bài bản vào soạn thảo văn bản, phân tích tài liệu, lập kế hoạch và xử lý email.",
    academySlug: "ai-academy",
    academyName: "AI ACADEMY",
    level: "Cơ bản",
    requiredTier: "free",
    isFree: true,
    priceVnd: 0,
    durationMinutes: 185,
    lessonCount: 12,
    isFeatured: true,
    isNewest: false,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Nắm vững công thức Prompt 5 thành phần cho kết quả chính xác",
      "Ứng dụng Google Workspace AI vào Docs, Sheets và Gmail",
      "Xây dựng thư viện câu lệnh dùng lại cho công việc hàng ngày",
    ],
    sections: [
      {
        id: "sec-ai-01-1",
        title: "Chương 1: Tư duy làm việc đúng với AI",
        lessons: [
          { id: "l-1", title: "Cách AI hiểu ngữ cảnh và vai trò", durationMinutes: 14, isPreview: true },
          { id: "l-2", title: "Công thức Prompt 5 bước chuẩn chuyên gia", durationMinutes: 18, isPreview: true },
        ],
      },
      {
        id: "sec-ai-01-2",
        title: "Chương 2: Ứng dụng thực tế trong Google Workspace",
        lessons: [
          { id: "l-3", title: "Tổng hợp báo cáo và viết email chuyên nghiệp", durationMinutes: 22, isPreview: false },
          { id: "l-4", title: "Phân tích bảng tính & tạo kế hoạch hành động", durationMinutes: 25, isPreview: false },
        ],
      },
    ],
  },
  {
    id: "course-ai-02",
    slug: "xay-dung-ai-agent-tu-dong-hoa-doanh-nghiep",
    title: "Xây Dựng Trợ Lý AI & Tự Động Hóa Quy Trình Doanh Nghiệp",
    subtitle: "Thiết kế AI Agent vận hành 24/7 cho bán hàng, CSKH và báo cáo nội bộ",
    description:
      "Chương trình chuyên sâu giúp chủ doanh nghiệp và trưởng bộ phận xây dựng trợ lý AI riêng dựa trên dữ liệu nội bộ, kết nối quy trình tự động hóa không cần lập trình phức tạp.",
    academySlug: "ai-academy",
    academyName: "AI ACADEMY",
    level: "Nâng cao",
    requiredTier: "premium",
    isFree: false,
    priceVnd: 1890000,
    originalPriceVnd: 2690000,
    durationMinutes: 420,
    lessonCount: 24,
    isFeatured: true,
    isNewest: true,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Thiết kế kiến trúc AI Agent theo quy trình thực tế của doanh nghiệp",
      "Chuẩn hóa kho tri thức nội bộ để trợ lý AI trả lời đúng nghiệp vụ",
      "Tự động hóa luồng thu thập lead, phản hồi và báo cáo định kỳ",
    ],
    sections: [
      {
        id: "sec-ai-02-1",
        title: "Chương 1: Kiến trúc AI Agent & Dữ liệu doanh nghiệp",
        lessons: [
          { id: "l-5", title: "Phân biệt Chatbot thông thường và AI Agent", durationMinutes: 16, isPreview: true },
          { id: "l-6", title: "Chuẩn bị tài liệu tri thức nội bộ (Knowledge Base)", durationMinutes: 24, isPreview: false },
        ],
      },
      {
        id: "sec-ai-02-2",
        title: "Chương 2: Tự động hóa quy trình đa bước",
        lessons: [
          { id: "l-7", title: "Kết nối biểu mẫu, CRM và thông báo tự động", durationMinutes: 30, isPreview: false },
          { id: "l-8", title: "Kiểm soát rủi ro và bảo mật dữ liệu doanh nghiệp", durationMinutes: 21, isPreview: false },
        ],
      },
    ],
  },
  {
    id: "course-media-01",
    slug: "san-xuat-video-ai-capcut-thuong-hieu-ca-nhan",
    title: "Sản Xuất Video AI & CapCut Xây Dựng Thương Hiệu Cá Nhân",
    subtitle: "Từ kịch bản, tạo ảnh AI đến dựng video chuyên nghiệp thu hút khách hàng",
    description:
      "Hướng dẫn trọn bộ quy trình sản xuất video ngắn và video đào tạo bằng công cụ AI kết hợp CapCut, giúp bạn xây dựng kênh truyền thông uy tín và nhất quán.",
    academySlug: "media-academy",
    academyName: "MEDIA ACADEMY",
    level: "Trung cấp",
    requiredTier: "basic",
    isFree: false,
    priceVnd: 990000,
    originalPriceVnd: 1490000,
    durationMinutes: 310,
    lessonCount: 18,
    isFeatured: true,
    isNewest: true,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Lên ý tưởng và viết kịch bản video giữ chân người xem trong 3 giây đầu",
      "Tạo ảnh minh họa đồng bộ phong cách bằng AI",
      "Dựng video mượt mà trên CapCut với phụ đề, nhịp điệu và màu sắc chuẩn",
    ],
    sections: [
      {
        id: "sec-m-01-1",
        title: "Chương 1: Kịch bản & Hình ảnh AI đồng bộ",
        lessons: [
          { id: "l-9", title: "Cấu trúc kịch bản video chuyên gia 60 giây", durationMinutes: 15, isPreview: true },
          { id: "l-10", title: "Tạo bộ ảnh minh họa nhất quán cho kênh", durationMinutes: 20, isPreview: false },
        ],
      },
      {
        id: "sec-m-01-2",
        title: "Chương 2: Dựng phim & Xuất bản đa nền tảng",
        lessons: [
          { id: "l-11", title: "Kỹ thuật dựng nhịp nhanh và phụ đề động trong CapCut", durationMinutes: 28, isPreview: false },
        ],
      },
    ],
  },
  {
    id: "course-finance-01",
    slug: "hoach-dinh-tai-chinh-ca-nhan-quan-ly-tai-san",
    title: "Hoạch Định Tài Chính Cá Nhân & Quản Lý Tài Sản Bền Vững",
    subtitle: "Làm chủ dòng tiền, xây quỹ an toàn và tư duy phân bổ tài sản thông minh",
    description:
      "Khóa học cung cấp bản đồ tài chính cá nhân rõ ràng: kiểm soát thu nhập – chi tiêu, thoát bẫy nợ tiêu dùng, lập quỹ dự phòng và chuẩn bị nền tảng đầu tư dài hạn.",
    academySlug: "finance-academy",
    academyName: "FINANCE ACADEMY",
    level: "Cơ bản",
    requiredTier: "basic",
    isFree: false,
    priceVnd: 890000,
    originalPriceVnd: 1290000,
    durationMinutes: 260,
    lessonCount: 15,
    isFeatured: true,
    isNewest: false,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Thiết lập hệ thống quản lý 6 tài khoản dòng tiền phù hợp thu nhập tại Việt Nam",
      "Tính toán chính xác mức quỹ dự phòng khẩn cấp cho bản thân và gia đình",
      "Hiểu nguyên tắc phân bổ tài sản theo mức độ chấp nhận rủi ro",
    ],
    sections: [
      {
        id: "sec-f-01-1",
        title: "Chương 1: Bức tranh sức khỏe tài chính cá nhân",
        lessons: [
          { id: "l-12", title: "Lập bảng cân đối tài sản và nợ cá nhân", durationMinutes: 17, isPreview: true },
          { id: "l-13", title: "Quy tắc kiểm soát chi tiêu không gây áp lực", durationMinutes: 19, isPreview: false },
        ],
      },
    ],
  },
  {
    id: "course-insurance-01",
    slug: "tu-van-bao-hiem-nhan-tho-va-ai-cham-soc-khach-hang",
    title: "Tư Vấn Bảo Hiểm Nhân Thọ Chuẩn Mực & Ứng Dụng AI",
    subtitle: "Phân tích nhu cầu đúng, xử lý từ chối tinh tế và chăm sóc khách hàng bằng AI",
    description:
      "Trang bị năng lực tư vấn bảo hiểm nhân thọ bài bản dựa trên hoạch định tài chính gia đình, kết hợp công cụ AI để cá nhân hóa giải pháp và chăm sóc khách hàng dài hạn.",
    academySlug: "insurance-academy",
    academyName: "INSURANCE ACADEMY",
    level: "Trung cấp",
    requiredTier: "premium",
    isFree: false,
    priceVnd: 1490000,
    originalPriceVnd: 1990000,
    durationMinutes: 350,
    lessonCount: 20,
    isFeatured: false,
    isNewest: true,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Thực hành bảng phân tích nhu cầu bảo vệ thu nhập và quỹ học vấn",
      "Xử lý 12 tình huống từ chối phổ biến bằng sự thấu hiểu và số liệu minh bạch",
      "Dùng AI xây dựng kịch bản tư vấn và lịch trình chăm sóc khách hàng tự động",
    ],
    sections: [
      {
        id: "sec-i-01-1",
        title: "Chương 1: Bản chất bảo hiểm & Phân tích nhu cầu",
        lessons: [
          { id: "l-14", title: "Định vị vai trò chuyên viên hoạch định bảo vệ tài chính", durationMinutes: 16, isPreview: true },
          { id: "l-15", title: "Quy trình đặt câu hỏi khơi gợi nhu cầu thực tế", durationMinutes: 23, isPreview: false },
        ],
      },
    ],
  },
  {
    id: "course-media-02",
    slug: "sang-tao-noi-dung-va-anh-ai-cho-nguoi-moi",
    title: "Sáng Tạo Nội Dung & Thiết Kế Hình Ảnh AI Từ Con Số 0",
    subtitle: "Khóa học nhập môn giúp bạn tạo bài viết và hình ảnh thu hút chỉ trong 15 phút",
    description:
      "Khóa học miễn phí giúp bạn làm quen với quy trình dùng AI lên ý tưởng bài đăng mạng xã hội và tạo hình ảnh minh họa chuyên nghiệp cho công việc truyền thông.",
    academySlug: "media-academy",
    academyName: "MEDIA ACADEMY",
    level: "Cơ bản",
    requiredTier: "free",
    isFree: true,
    priceVnd: 0,
    durationMinutes: 120,
    lessonCount: 8,
    isFeatured: false,
    isNewest: true,
    instructorName: "Lê Huy Toàn",
    outcomes: [
      "Xây dựng lịch nội dung 30 ngày bằng AI",
      "Viết câu lệnh tạo ảnh đúng bố cục và ánh sáng mong muốn",
    ],
    sections: [
      {
        id: "sec-m-02-1",
        title: "Chương 1: Khởi động sáng tạo nội dung với AI",
        lessons: [
          { id: "l-16", title: "3 bước lên tuyến nội dung chuẩn chân dung khách hàng", durationMinutes: 15, isPreview: true },
        ],
      },
    ],
  },
];

export const MEMBERSHIP_PLANS: MembershipPlanPreview[] = [
  {
    code: "FREE",
    name: "Thành viên FREE",
    priceVnd: 0,
    billingLabel: "Miễn phí trọn đời",
    description: "Khởi đầu hành trình học tập với các khóa nền tảng và tài liệu mở.",
    features: [
      "Đăng ký tài khoản miễn phí",
      "Truy cập toàn bộ khóa học miễn phí",
      "Nhận tài liệu PDF miễn phí đi kèm",
      "Nhận thông báo khi có khóa học mới",
    ],
  },
  {
    code: "BASIC",
    name: "Thành viên BASIC",
    priceVnd: 1490000,
    billingLabel: "Gói năm / Truy cập tiêu chuẩn",
    description: "Phù hợp cho cá nhân muốn học bài bản các chuyên đề nền tảng và ứng dụng.",
    features: [
      "Truy cập toàn bộ khóa học thuộc gói BASIC & FREE",
      "Xem video bài giảng chất lượng cao",
      "Tải tài liệu thực hành được cấp quyền",
      "Theo dõi tiến độ học tập trên Dashboard",
    ],
  },
  {
    code: "PREMIUM",
    name: "Thành viên PREMIUM",
    priceVnd: 3490000,
    billingLabel: "Gói năm / Toàn quyền học viện",
    description: "Giải pháp toàn diện cho chuyên gia, tư vấn viên và chủ doanh nghiệp.",
    highlighted: true,
    features: [
      "Truy cập toàn bộ thư viện khóa học Premium",
      "Xem các chuyên đề nâng cao (AI Agent, Bảo hiểm & Tài chính)",
      "Truy cập kho tài liệu & mẫu biểu chuyên sâu",
      "Làm bài kiểm tra đánh giá năng lực",
      "Nhận chứng nhận hoàn thành khi đủ điều kiện",
    ],
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "rev-1",
    name: "Nguyễn Minh Tuấn",
    role: "Trưởng phòng Kinh doanh",
    academy: "AI ACADEMY",
    quote:
      "Sau 2 tuần áp dụng quy trình Prompt và Google Workspace AI từ thầy Toàn, đội ngũ của tôi giảm một nửa thời gian làm báo cáo tuần và chuẩn hóa toàn bộ email chăm sóc khách hàng.",
  },
  {
    id: "rev-2",
    name: "Trần Thu Hà",
    role: "Chuyên viên Tư vấn Bảo hiểm",
    academy: "INSURANCE ACADEMY",
    quote:
      "Phần phân tích nhu cầu tài chính và ứng dụng AI soạn kịch bản tư vấn thực sự khác biệt. Khách hàng tin tưởng hơn hẳn vì giải pháp có số liệu rõ ràng, không nói chung chung.",
  },
  {
    id: "rev-3",
    name: "Phạm Quốc Bảo",
    role: "Nhà sáng tạo nội dung tự do",
    academy: "MEDIA ACADEMY",
    quote:
      "Khóa Video AI và CapCut giúp tôi đi từ con số 0 đến quy trình sản xuất 3 video mỗi tuần mà vẫn giữ được chất lượng hình ảnh đồng bộ và chuyên nghiệp.",
  },
];

export const FAQS: FaqItem[] = [
  {
    id: "faq-1",
    question: "Người mới chưa biết gì về AI hoặc tài chính có học được không?",
    answer:
      "Hoàn toàn được. Các khóa học tại LHT ACADEMY được phân chia rõ theo trình độ Cơ bản, Trung cấp và Nâng cao. Bạn có thể bắt đầu từ các khóa miễn phí hoặc lộ trình Cơ bản trước khi lên các chuyên đề chuyên sâu.",
  },
  {
    id: "faq-2",
    question: "Tôi có thể mua lẻ từng khóa học thay vì đăng ký gói thành viên không?",
    answer:
      "Có. Hệ thống hỗ trợ linh hoạt cả hai hình thức: đăng ký gói thành viên (FREE, BASIC, PREMIUM) để truy cập theo thư viện, hoặc mua lẻ từng khóa học riêng biệt phù hợp với nhu cầu của bạn.",
  },
  {
    id: "faq-3",
    question: "Hình thức thanh toán và kích hoạt khóa học diễn ra như thế nào?",
    answer:
      "Giai đoạn đầu nền tảng hỗ trợ thanh toán chuyển khoản ngân hàng theo mã đơn hàng riêng. Sau khi bạn gửi xác nhận chuyển khoản và quản trị viên đối soát thành công, hệ thống tự động cấp quyền truy cập khóa học vào tài khoản của bạn.",
  },
  {
    id: "faq-4",
    question: "Học viên có nhận được tài liệu thực hành và chứng nhận hoàn thành không?",
    answer:
      "Mỗi khóa học đều đi kèm tài liệu PDF/mẫu biểu phù hợp với quyền lợi gói học. Học viên gói PREMIUM hoặc hoàn thành đầy đủ bài học và bài kiểm tra đạt chuẩn sẽ được cấp chứng nhận hoàn thành trên hệ thống.",
  },
];

export function getCourseBySlug(slug: string): CourseItem | undefined {
  return CATALOG_COURSES.find((c) => c.slug === slug);
}

export function getCoursesByAcademy(academySlug: AcademySlug): CourseItem[] {
  return CATALOG_COURSES.filter((c) => c.academySlug === academySlug);
}
