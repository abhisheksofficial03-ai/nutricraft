import { randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { mapOrderRow, mapRecipeRow } from "@/lib/db/mappers";
import {
  ORDER_STATUS_LABELS,
  validateOrderTransition,
  validatePaymentTransition,
} from "@/lib/orders/state-machine";
import type {
  OrderDTO,
  OrderRecipeSnapshot,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PublicUser,
} from "@/types/domain";

const DELIVERY_FEE_CENTS = 299;

function generateOrderNumber(): string {
  const num = 1000 + Math.floor(Math.random() * 9000);
  const tag = randomBytes(1).toString("hex").toUpperCase();
  return `NC-${num}${tag}`;
}

function generatePaymentRef(): string {
  return `SIM-${randomBytes(4).toString("hex").toUpperCase()}`;
}

async function fetchFullOrder(id: string) {
  const db = getDb();
  if (!db) return null;

  return db.orm.public.Order.where({ id })
    .include("customer", (u) => u.select("name", "email"))
    .include("cook", (u) => u.select("name"))
    .include("deliveryPartner", (u) => u.select("name"))
    .include("events", (e) => e.orderBy((x) => x.createdAt.asc()))
    .include("payment")
    .include("delivery", (d) =>
      d.include("deliveryPartner", (u) => u.select("name"))
    )
    .first();
}

export async function listOrdersForUser(user: PublicUser): Promise<OrderDTO[]> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const rows = await db.orm.public.Order
    .with((q) => {
      if (user.role === "ADMIN" || user.role === "COOK") {
        return undefined;
      }
      if (user.role === "DELIVERY_PARTNER") {
        return q.where((o) =>
          o.status.in([
            "READY_FOR_PICKUP",
            "ASSIGNED_TO_DELIVERY",
            "PICKED_UP",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "COMPLETED",
          ])
        );
      }
      return q.where({ customerId: user.id });
    })
    .include("customer", (u) => u.select("name", "email"))
    .include("cook", (u) => u.select("name"))
    .include("deliveryPartner", (u) => u.select("name"))
    .include("events", (e) => e.orderBy((x) => x.createdAt.asc()))
    .include("payment")
    .include("delivery", (d) =>
      d.include("deliveryPartner", (u) => u.select("name"))
    )
    .orderBy((o) => o.createdAt.desc())
    .all();

  return rows.map(mapOrderRow);
}

export async function getOrderById(
  id: string,
  user: PublicUser
): Promise<OrderDTO | null> {
  const row = await fetchFullOrder(id);
  if (!row) return null;

  const allowed =
    user.role === "ADMIN" ||
    user.role === "COOK" ||
    row.customerId === user.id ||
    (user.role === "DELIVERY_PARTNER" &&
      (row.deliveryPartnerId === user.id ||
        row.status === "READY_FOR_PICKUP" ||
        row.deliveryPartnerId === null));

  if (!allowed) return null;
  return mapOrderRow(row);
}

export async function createOrder(
  input: {
    recipeId: string;
    servings: number;
    deliveryAddress: string;
    customerNotes?: string;
    paymentMethod: PaymentMethod;
  },
  customer: PublicUser
): Promise<
  { ok: true; order: OrderDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const recipeRow = await db.orm.public.Recipe.where({ id: input.recipeId })
    .include("ingredients", (ri) =>
      ri.include("ingredient").orderBy((x) => x.displayOrder.asc())
    )
    .include("steps", (s) => s.orderBy((x) => x.stepNumber.asc()))
    .first();

  if (!recipeRow) {
    return { ok: false, message: "Selected recipe was not found.", status: 404 };
  }

  if (!recipeRow.isPublic && recipeRow.ownerId !== customer.id && customer.role !== "ADMIN") {
    return { ok: false, message: "You cannot order this private recipe.", status: 403 };
  }

  const mappedRecipe = mapRecipeRow(recipeRow);
  const scaleFactor = input.servings / Math.max(1, mappedRecipe.servings);

  const snapshot: OrderRecipeSnapshot = {
    recipeId: mappedRecipe.id,
    title: mappedRecipe.title,
    category: mappedRecipe.category,
    difficulty: mappedRecipe.difficulty,
    servings: input.servings,
    imagePath: mappedRecipe.imagePath,
    ingredients: mappedRecipe.ingredients.map((ri) => ({
      ingredientId: ri.ingredientId,
      name: ri.ingredientName,
      quantity: Math.round(ri.quantity * scaleFactor * 100) / 100,
      unit: ri.unit,
      preparationNote: ri.preparationNote,
    })),
    steps: mappedRecipe.steps.map((step) => ({
      stepNumber: step.stepNumber,
      instructions: step.instructions,
      durationMinutes: step.durationMinutes,
    })),
    nutritionPerServing: mappedRecipe.nutrition.perServing,
    nutritionTotal: {
      calories:
        mappedRecipe.nutrition.perServing.calories !== null
          ? Math.round(mappedRecipe.nutrition.perServing.calories * input.servings)
          : null,
      proteinGrams:
        mappedRecipe.nutrition.perServing.proteinGrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.proteinGrams * input.servings * 10) / 10
          : null,
      carbsGrams:
        mappedRecipe.nutrition.perServing.carbsGrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.carbsGrams * input.servings * 10) / 10
          : null,
      fatGrams:
        mappedRecipe.nutrition.perServing.fatGrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.fatGrams * input.servings * 10) / 10
          : null,
      fiberGrams:
        mappedRecipe.nutrition.perServing.fiberGrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.fiberGrams * input.servings * 10) / 10
          : null,
      sugarGrams:
        mappedRecipe.nutrition.perServing.sugarGrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.sugarGrams * input.servings * 10) / 10
          : null,
      sodiumMilligrams:
        mappedRecipe.nutrition.perServing.sodiumMilligrams !== null
          ? Math.round(mappedRecipe.nutrition.perServing.sodiumMilligrams * input.servings)
          : null,
    },
    capturedAt: new Date().toISOString(),
  };

  const perServingCents = Math.max(
    450,
    Math.round(mappedRecipe.priceCents / Math.max(1, mappedRecipe.servings))
  );
  const subtotalCents = perServingCents * input.servings;
  const totalCents = subtotalCents + DELIVERY_FEE_CENTS;

  const createdOrderId = await db.transaction(async (tx) => {
    const order = await tx.orm.public.Order.create({
      orderNumber: generateOrderNumber(),
      customerId: customer.id,
      recipeId: mappedRecipe.id,
      status: "PLACED",
      servings: input.servings,
      subtotalCents,
      deliveryFeeCents: DELIVERY_FEE_CENTS,
      totalCents,
      deliveryAddress: input.deliveryAddress.trim(),
      customerNotes: input.customerNotes?.trim() || null,
      recipeSnapshotJson: JSON.parse(JSON.stringify(snapshot)),
    });

    await tx.orm.public.OrderEvent.create({
      orderId: order.id,
      status: "PLACED",
      actorId: customer.id,
      actorName: customer.name,
      actorRole: customer.role,
      note: `Order placed (${input.servings} ${input.servings === 1 ? "serving" : "servings"}) with ${
        input.paymentMethod === "ONLINE_PAYMENT" ? "simulated online payment" : "Cash on Delivery"
      }.`,
    });

    await tx.orm.public.Payment.create({
      orderId: order.id,
      method: input.paymentMethod,
      status: "PENDING",
      amountCents: totalCents,
      currency: "USD",
      referenceCode: generatePaymentRef(),
      isSimulated: true,
    });

    await tx.orm.public.DeliveryAssignment.create({
      orderId: order.id,
      status: "UNASSIGNED",
      dropoffAddress: input.deliveryAddress.trim(),
      pickupNote: "NutriCraft Studio Kitchen — Dispatch Counter",
    });

    return order.id;
  });

  const full = await fetchFullOrder(createdOrderId);
  if (!full) {
    return { ok: false, message: "Order created but could not be reloaded.", status: 500 };
  }
  return { ok: true, order: mapOrderRow(full) };
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  actor: PublicUser,
  note?: string
): Promise<
  { ok: true; order: OrderDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const existing = await fetchFullOrder(orderId);
  if (!existing) {
    return { ok: false, message: "Order not found.", status: 404 };
  }

  // Ownership check for customers
  if (actor.role === "CUSTOMER" && existing.customerId !== actor.id) {
    return { ok: false, message: "You do not own this order.", status: 403 };
  }

  // Check state machine + role permission
  const check = validateOrderTransition(
    existing.status as OrderStatus,
    nextStatus,
    actor.role
  );
  if (!check.ok) {
    return { ok: false, message: check.message, status: 400 };
  }

  // Delivery partner can only progress orders assigned to them (unless accepting an unassigned READY_FOR_PICKUP order)
  if (
    actor.role === "DELIVERY_PARTNER" &&
    nextStatus !== "ASSIGNED_TO_DELIVERY" &&
    existing.deliveryPartnerId !== actor.id
  ) {
    return {
      ok: false,
      message: "This delivery is assigned to another partner.",
      status: 403,
    };
  }

  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.orm.public.Order.where({ id: orderId }).updateFirst({
      status: nextStatus,
      ...(actor.role === "COOK" && nextStatus === "ACCEPTED"
        ? { cookId: actor.id }
        : {}),
      ...(actor.role === "DELIVERY_PARTNER" && nextStatus === "ASSIGNED_TO_DELIVERY"
        ? { deliveryPartnerId: actor.id }
        : {}),
    });

    if (nextStatus === "ASSIGNED_TO_DELIVERY") {
      await tx.orm.public.DeliveryAssignment.where({ orderId }).updateFirst({
        status: "ASSIGNED",
        ...(actor.role === "DELIVERY_PARTNER"
          ? { deliveryPartnerId: actor.id }
          : {}),
        assignedAt: now,
      });
    } else if (nextStatus === "PICKED_UP") {
      await tx.orm.public.DeliveryAssignment.where({ orderId }).updateFirst({
        status: "PICKED_UP",
        pickedUpAt: now,
      });
    } else if (nextStatus === "OUT_FOR_DELIVERY") {
      await tx.orm.public.DeliveryAssignment.where({ orderId }).updateFirst({
        status: "OUT_FOR_DELIVERY",
        outForDeliveryAt: now,
      });
    } else if (nextStatus === "DELIVERED") {
      await tx.orm.public.DeliveryAssignment.where({ orderId }).updateFirst({
        status: "DELIVERED",
        deliveredAt: now,
      });
    }

    await tx.orm.public.OrderEvent.create({
      orderId,
      status: nextStatus,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      note: note?.trim() || `${ORDER_STATUS_LABELS[nextStatus]}`,
    });
  });

  const reloaded = await fetchFullOrder(orderId);
  if (!reloaded) {
    return { ok: false, message: "Order updated but failed to reload.", status: 500 };
  }
  return { ok: true, order: mapOrderRow(reloaded) };
}

export async function updateOrderPayment(
  orderId: string,
  nextStatus: PaymentStatus,
  actor: PublicUser
): Promise<
  { ok: true; order: OrderDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const existing = await fetchFullOrder(orderId);
  if (!existing || !existing.payment) {
    return { ok: false, message: "Order or payment record not found.", status: 404 };
  }

  if (actor.role === "CUSTOMER" && existing.customerId !== actor.id) {
    return { ok: false, message: "You do not own this order.", status: 403 };
  }

  if (actor.role === "DELIVERY_PARTNER" && existing.deliveryPartnerId !== actor.id) {
    return {
      ok: false,
      message: "You are not assigned to this delivery.",
      status: 403,
    };
  }

  const check = validatePaymentTransition(
    existing.payment.method as PaymentMethod,
    existing.payment.status as PaymentStatus,
    nextStatus,
    actor.role
  );
  if (!check.ok) {
    return { ok: false, message: check.message, status: 400 };
  }

  const paidAt = nextStatus === "PAID" || nextStatus === "COLLECTED" ? new Date() : null;

  await db.transaction(async (tx) => {
    await tx.orm.public.Payment.where({ orderId }).updateFirst({
      status: nextStatus,
      paidAt,
    });

    await tx.orm.public.OrderEvent.create({
      orderId,
      status: existing.status as OrderStatus,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      note: `Payment marked ${nextStatus} (simulated prototype transaction).`,
    });
  });

  const reloaded = await fetchFullOrder(orderId);
  if (!reloaded) {
    return { ok: false, message: "Payment updated but failed to reload.", status: 500 };
  }
  return { ok: true, order: mapOrderRow(reloaded) };
}

export async function assignOrderStaff(
  orderId: string,
  input: { cookId?: string; deliveryPartnerId?: string; note?: string },
  admin: PublicUser
): Promise<
  { ok: true; order: OrderDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const existing = await fetchFullOrder(orderId);
  if (!existing) {
    return { ok: false, message: "Order not found.", status: 404 };
  }

  await db.transaction(async (tx) => {
    const orderPatch: {
      cookId?: string;
      deliveryPartnerId?: string;
      status?: OrderStatus;
    } = {};

    if (input.cookId) {
      orderPatch.cookId = input.cookId;
    }
    if (input.deliveryPartnerId) {
      orderPatch.deliveryPartnerId = input.deliveryPartnerId;
      if (existing.status === "READY_FOR_PICKUP") {
        orderPatch.status = "ASSIGNED_TO_DELIVERY";
      }
      await tx.orm.public.DeliveryAssignment.where({ orderId }).updateFirst({
        deliveryPartnerId: input.deliveryPartnerId,
        status: existing.delivery?.status === "UNASSIGNED" ? "ASSIGNED" : existing.delivery?.status,
        assignedAt: new Date(),
      });
    }

    if (Object.keys(orderPatch).length > 0) {
      await tx.orm.public.Order.where({ id: orderId }).updateFirst(orderPatch);
    }

    await tx.orm.public.OrderEvent.create({
      orderId,
      status: (orderPatch.status ?? existing.status) as OrderStatus,
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      note:
        input.note?.trim() ||
        `Admin updated staff assignment${input.cookId ? " (cook)" : ""}${
          input.deliveryPartnerId ? " (delivery partner)" : ""
        }.`,
    });
  });

  const reloaded = await fetchFullOrder(orderId);
  if (!reloaded) {
    return { ok: false, message: "Assignment updated but failed to reload.", status: 500 };
  }
  return { ok: true, order: mapOrderRow(reloaded) };
}
