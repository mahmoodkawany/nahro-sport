import type { OrderStatus } from "./types";

export const ORDER_STATUSES: { id: OrderStatus; label: string; tone: "blue" | "amber" | "violet" | "green" | "red" }[] = [
  { id: "new", label: "جديد", tone: "blue" },
  { id: "processing", label: "قيد التجهيز", tone: "amber" },
  { id: "shipped", label: "تم الشحن", tone: "violet" },
  { id: "completed", label: "مكتمل", tone: "green" },
  { id: "cancelled", label: "ملغي", tone: "red" },
];

export const statusInfo = (s: string) => ORDER_STATUSES.find((x) => x.id === s) ?? ORDER_STATUSES[0];
