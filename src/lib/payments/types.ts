export type PlanCode = "FREE" | "BASIC" | "PREMIUM";
export type BillingCycle = "monthly" | "quarterly" | "yearly" | "lifetime";
export type OrderStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded"
  | "expired";
export type PaymentMethod = "vietqr" | "payos" | "vnpay" | "free";
export type PaymentProviderId = "vietqr" | "payos" | "vnpay";
export type SubscriptionStatus = "active" | "expired" | "cancelled" | "revoked";

export interface MembershipPlanRecord {
  id: string;
  code: PlanCode;
  name: string;
  description: string;
  price_vnd: number;
  billing_cycle: BillingCycle;
  duration_days: number | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  user_id: string;
  order_type: "course" | "membership";
  subtotal_vnd: number;
  discount_vnd: number;
  total_vnd: number;
  payment_method: PaymentMethod;
  status: OrderStatus;
  expires_at: string | null;
  paid_at: string | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string | null;
  created_at: string;
}

export interface SubscriptionRecord {
  id: string;
  user_id: string;
  plan_id: string;
  order_id: string | null;
  status: SubscriptionStatus;
  starts_at: string;
  expires_at: string | null;
  created_at: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  applies_to: "all" | "course" | "membership";
  max_uses: number | null;
  used_count: number;
  min_order_vnd: number;
  expires_at: string | null;
  is_active: boolean;
}

export function getBillingCycleLabel(cycle: BillingCycle): string {
  const map: Record<BillingCycle, string> = {
    monthly: "Hàng tháng",
    quarterly: "Theo quý (3 tháng)",
    yearly: "Hàng năm (12 tháng)",
    lifetime: "Trọn đời",
  };
  return map[cycle];
}

export function getOrderStatusLabel(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending: "Chờ thanh toán",
    paid: "Đã thanh toán",
    failed: "Thất bại",
    cancelled: "Đã hủy",
    refunded: "Đã hoàn tiền",
    expired: "Hết hạn",
  };
  return map[status];
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  const map: Record<PaymentMethod, string> = {
    vietqr: "Chuyển khoản VietQR",
    payos: "Cổng thanh toán PayOS",
    vnpay: "Cổng thanh toán VNPay",
    free: "Miễn phí",
  };
  return map[method];
}
