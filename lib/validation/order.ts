import { z } from "zod";

export const orderStatusSchema = z.enum([
  "PLACED",
  "ACCEPTED",
  "COOKING",
  "COOKING_COMPLETED",
  "READY_FOR_PICKUP",
  "ASSIGNED_TO_DELIVERY",
  "PICKED_UP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
]);

export const paymentMethodSchema = z.enum(["ONLINE_PAYMENT", "CASH_ON_DELIVERY"]);
export const paymentStatusSchema = z.enum(["PENDING", "PAID", "FAILED", "COLLECTED"]);

export const createOrderSchema = z.object({
  recipeId: z.string().uuid("A valid recipe ID is required."),
  servings: z.number().int().min(1).max(20),
  deliveryAddress: z
    .string()
    .trim()
    .min(6, "Please provide a complete delivery address.")
    .max(300),
  customerNotes: z.string().trim().max(500).optional(),
  paymentMethod: paymentMethodSchema,
});

export const transitionOrderSchema = z.object({
  status: orderStatusSchema,
  note: z.string().trim().max(300).optional(),
});

export const updatePaymentSchema = z.object({
  status: paymentStatusSchema,
});

export const assignStaffSchema = z.object({
  cookId: z.string().uuid().optional(),
  deliveryPartnerId: z.string().uuid().optional(),
  note: z.string().trim().max(240).optional(),
});
