import { OrderStatus, PaymentMethod } from "@/domain/enums";
import { Decimal } from "@prisma/client/runtime/library";

export interface OrderItemEntity {
  id: string;
  productId: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  quantity: number;
  unitPrice: Decimal;
  subtotal: Decimal;
  notes?: string | null;
}

export interface OrderEntity {
  id: string;
  orderNumber: number;
  branchId: string;
  tableId?: string | null;
  tableNumber?: number | null;
  userId: string;
  waiterName: string;
  status: OrderStatus;
  subtotal: Decimal;
  tax: Decimal;
  total: Decimal;
  notes?: string | null;
  items: OrderItemEntity[];
  payment?: {
    id: string;
    method: PaymentMethod;
    amount: Decimal;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}
