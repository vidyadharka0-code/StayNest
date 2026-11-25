import { createHash } from "crypto";
import { prisma } from "../config/prisma.js";
import { PaymentMethod, RentStatus, Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { maskIdProof } from "./member.service.js";
import { getTodayDate } from "./rent.service.js";
import {
  RecordPaymentInput,
  ReversePaymentInput,
  ListPaymentsParams,
  PaymentSummaryParams,
  validateIdempotencyKey,
} from "../validators/payment.validators.js";
import { generatePaymentReceiptPdf, ReceiptData } from "./receipt.service.js";

/**
 * Generates a SHA-256 hash of the normalized payment request payload
 */
export function computeRequestHash(payload: RecordPaymentInput): string {
  const normalized = {
    rentRecordId: payload.rentRecordId,
    amount: Number(payload.amount).toFixed(2),
    paymentMethod: payload.paymentMethod,
    transactionReference: payload.transactionReference ? payload.transactionReference.trim() : null,
    paymentDate: payload.paymentDate ? payload.paymentDate.trim() : null,
  };
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

/**
 * Formats a payment database record into a clean, safe response DTO
 */
export function formatPaymentResponse(payment: any) {
  const paymentAmount = Number(payment.amount);
  const totalRent = payment.rentRecord ? Number(payment.rentRecord.totalDue) : null;
  const amountPaidTotal = payment.rentRecord ? Number(payment.rentRecord.amountPaid) : null;
  const balance =
    totalRent !== null && amountPaidTotal !== null
      ? Math.max(0, Number((totalRent - amountPaidTotal).toFixed(2)))
      : null;

  return {
    id: payment.id,
    paymentId: payment.id,
    rentRecordId: payment.rentRecordId,
    memberId: payment.memberId,
    amount: paymentAmount,
    paymentDate: payment.paymentDate instanceof Date ? payment.paymentDate.toISOString().split("T")[0] : payment.paymentDate,
    paymentMethod: payment.paymentMethod,
    transactionReference: payment.transactionReference,
    notes: payment.notes,
    idempotencyKey: payment.idempotencyKey,
    isReversed: payment.isReversed,
    reversedAt: payment.reversedAt ? payment.reversedAt.toISOString() : null,
    reversalReason: payment.reversalReason,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
    totalDue: totalRent,
    amountPaid: amountPaidTotal,
    balance,
    rentStatus: payment.rentRecord?.status || null,
    member: payment.member
      ? {
          id: payment.member.id,
          fullName: payment.member.fullName,
          phone: payment.member.phone,
          email: payment.member.email,
          ...(payment.member.idProofNumber
            ? { idProofNumberMasked: maskIdProof(payment.member.idProofNumber) }
            : {}),
        }
      : undefined,
    rentRecord: payment.rentRecord
      ? {
          id: payment.rentRecord.id,
          billingPeriod: payment.rentRecord.billingPeriod,
          dueDate: payment.rentRecord.dueDate instanceof Date ? payment.rentRecord.dueDate.toISOString().split("T")[0] : payment.rentRecord.dueDate,
          totalDue: Number(payment.rentRecord.totalDue),
          amountPaid: Number(payment.rentRecord.amountPaid),
          balance,
          status: payment.rentRecord.status,
        }
      : undefined,
    recordedBy: payment.recordedBy
      ? {
          id: payment.recordedBy.id,
          name: payment.recordedBy.name,
          email: payment.recordedBy.email,
        }
      : undefined,
    reversedBy: payment.reversedBy
      ? {
          id: payment.reversedBy.id,
          name: payment.reversedBy.name,
          email: payment.reversedBy.email,
        }
      : undefined,
  };
}

/**
 * Record a full or partial rent payment within an atomic transaction.
 * Concurrency-safe via InnoDB row-locking and idempotency key enforcement.
 */
export async function recordPayment(
  input: RecordPaymentInput,
  recordedByUserId: number,
  idempotencyKeyHeader?: string | null
) {
  // 1. Validate Idempotency Key if supplied
  let validatedKey: string | null = null;
  if (idempotencyKeyHeader) {
    validatedKey = validateIdempotencyKey(idempotencyKeyHeader);
    if (!validatedKey) {
      throw new AppError(
        "Invalid Idempotency-Key header. Must be 8-100 alphanumeric characters, colons, hyphens, or underscores.",
        400,
        { header: idempotencyKeyHeader },
        "INVALID_IDEMPOTENCY_KEY"
      );
    }
  }

  const currentHash = computeRequestHash(input);

  // 2. Pre-check for existing idempotency key before entering transaction
  if (validatedKey) {
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey: validatedKey },
      include: {
        rentRecord: true,
        member: true,
        recordedBy: true,
      },
    });

    if (existingPayment) {
      if (existingPayment.requestHash === currentHash) {
        // Idempotent replay: return existing payment without duplicating
        return {
          payment: formatPaymentResponse(existingPayment),
          isReplay: true,
        };
      } else {
        // Idempotency key reused with mismatched request payload
        throw new AppError(
          "Idempotency key has already been used for a different payment request.",
          409,
          { idempotencyKey: validatedKey },
          "IDEMPOTENCY_KEY_CONFLICT"
        );
      }
    }
  }

  // 3. Execute ACID Transaction with InnoDB Row Locking
  try {
    const result = await prisma.$transaction(async (tx) => {
      // If idempotency key was supplied, check again inside transaction for strict race condition defense
      if (validatedKey) {
        const raceCheck = await tx.payment.findUnique({
          where: { idempotencyKey: validatedKey },
          include: { rentRecord: true, member: true, recordedBy: true },
        });
        if (raceCheck) {
          if (raceCheck.requestHash === currentHash) {
            return { payment: formatPaymentResponse(raceCheck), isReplay: true };
          } else {
            throw new AppError(
              "Idempotency key has already been used for a different payment request.",
              409,
              { idempotencyKey: validatedKey },
              "IDEMPOTENCY_KEY_CONFLICT"
            );
          }
        }
      }

      // Exclusive row-level lock on the target RentRecord
      const lockedRents: any[] = await tx.$queryRaw`
        SELECT id, member_id, total_due, amount_paid, status, due_date
        FROM rent_records
        WHERE id = ${input.rentRecordId}
        FOR UPDATE
      `;

      if (!lockedRents || lockedRents.length === 0) {
        throw new AppError(
          "Rent record not found",
          404,
          { rentRecordId: input.rentRecordId },
          "RENT_RECORD_NOT_FOUND"
        );
      }

      const rent = lockedRents[0];

      // Check if already fully settled
      const totalDueDecimal = new Prisma.Decimal(rent.total_due);
      const currentPaidDecimal = new Prisma.Decimal(rent.amount_paid);

      if (rent.status === RentStatus.PAID || currentPaidDecimal.greaterThanOrEqualTo(totalDueDecimal)) {
        throw new AppError(
          "This rent record has already been fully settled.",
          409,
          {
            rentRecordId: input.rentRecordId,
            totalDue: Number(totalDueDecimal),
            amountPaid: Number(currentPaidDecimal),
            status: rent.status,
          },
          "RENT_ALREADY_SETTLED"
        );
      }

      // Calculate remaining balance with exact decimal arithmetic
      const balanceDecimal = totalDueDecimal.sub(currentPaidDecimal);
      const paymentAmountDecimal = new Prisma.Decimal(input.amount);

      // Prevent overpayment
      if (paymentAmountDecimal.greaterThan(balanceDecimal)) {
        throw new AppError(
          `Payment amount ₹${paymentAmountDecimal.toFixed(2)} exceeds outstanding balance ₹${balanceDecimal.toFixed(2)}.`,
          409,
          {
            rentRecordId: input.rentRecordId,
            totalDue: Number(totalDueDecimal),
            amountPaid: Number(currentPaidDecimal),
            balance: Number(balanceDecimal),
            attemptedPayment: Number(paymentAmountDecimal),
          },
          "PAYMENT_EXCEEDS_BALANCE"
        );
      }

      // Determine payment date (default to current local time if not supplied)
      const parsedPaymentDate = input.paymentDate
        ? new Date(input.paymentDate)
        : new Date();

      // Create permanent, immutable payment record
      const createdPayment = await tx.payment.create({
        data: {
          rentRecordId: input.rentRecordId,
          memberId: rent.member_id,
          amount: paymentAmountDecimal,
          paymentDate: parsedPaymentDate,
          paymentMethod: input.paymentMethod,
          transactionReference: input.transactionReference ? input.transactionReference.trim() : null,
          recordedByUserId,
          notes: input.notes ? input.notes.trim() : null,
          idempotencyKey: validatedKey,
          requestHash: currentHash,
          isReversed: false,
        },
      });

      // Recalculate rent amountPaid
      const newPaidDecimal = currentPaidDecimal.add(paymentAmountDecimal);
      const newStatus = newPaidDecimal.greaterThanOrEqualTo(totalDueDecimal)
        ? RentStatus.PAID
        : RentStatus.PARTIALLY_PAID;

      // Update rent record balance and status
      const updatedRent = await tx.rentRecord.update({
        where: { id: input.rentRecordId },
        data: {
          amountPaid: newPaidDecimal,
          status: newStatus,
        },
        include: {
          member: true,
        },
      });

      const responsePayload = {
        id: createdPayment.id,
        paymentId: createdPayment.id,
        rentRecordId: createdPayment.rentRecordId,
        memberId: createdPayment.memberId,
        amount: Number(paymentAmountDecimal),
        paymentMethod: createdPayment.paymentMethod,
        transactionReference: createdPayment.transactionReference,
        paymentDate: createdPayment.paymentDate.toISOString().split("T")[0],
        totalDue: Number(totalDueDecimal),
        amountPaid: Number(newPaidDecimal),
        balance: Math.max(0, Number(totalDueDecimal.sub(newPaidDecimal).toFixed(2))),
        rentStatus: newStatus,
        notes: createdPayment.notes,
        isReversed: false,
        createdAt: createdPayment.createdAt.toISOString(),
      };

      return { payment: responsePayload, isReplay: false };
    });

    return result;
  } catch (error: any) {
    // If a concurrent thread won the race with the exact same idempotency key
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      if (validatedKey) {
        const winningPayment = await prisma.payment.findUnique({
          where: { idempotencyKey: validatedKey },
          include: { rentRecord: true, member: true, recordedBy: true },
        });
        if (winningPayment) {
          if (winningPayment.requestHash === currentHash) {
            return { payment: formatPaymentResponse(winningPayment), isReplay: true };
          }
          throw new AppError(
            "Idempotency key has already been used for a different payment request.",
            409,
            { idempotencyKey: validatedKey },
            "IDEMPOTENCY_KEY_CONFLICT"
          );
        }
      }
    }
    throw error;
  }
}

/**
 * Reverses a recorded payment and automatically restores the rent balance and status
 */
export async function reversePayment(
  paymentId: number,
  input: ReversePaymentInput,
  reversedByUserId: number
) {
  return await prisma.$transaction(async (tx) => {
    // 1. Lock payment row
    const lockedPayments: any[] = await tx.$queryRaw`
      SELECT id, rent_record_id, member_id, amount, is_reversed
      FROM payments
      WHERE id = ${paymentId}
      FOR UPDATE
    `;

    if (!lockedPayments || lockedPayments.length === 0) {
      throw new AppError(
        "Payment record not found",
        404,
        { paymentId },
        "PAYMENT_NOT_FOUND"
      );
    }

    const targetPayment = lockedPayments[0];

    // Prevent reversing an already reversed payment
    if (Boolean(targetPayment.is_reversed)) {
      throw new AppError(
        "This payment has already been reversed.",
        400,
        { paymentId },
        "PAYMENT_ALREADY_REVERSED"
      );
    }

    // 2. Lock corresponding rent record
    const lockedRents: any[] = await tx.$queryRaw`
      SELECT id, total_due, amount_paid, due_date
      FROM rent_records
      WHERE id = ${targetPayment.rent_record_id}
      FOR UPDATE
    `;

    if (!lockedRents || lockedRents.length === 0) {
      throw new AppError(
        "Associated rent record not found",
        404,
        { rentRecordId: targetPayment.rent_record_id },
        "RENT_RECORD_NOT_FOUND"
      );
    }

    const rent = lockedRents[0];
    const totalDueDecimal = new Prisma.Decimal(rent.total_due);
    const reversalTime = new Date();

    // 3. Mark payment as reversed (never deleted)
    const updatedPayment = await tx.payment.update({
      where: { id: paymentId },
      data: {
        isReversed: true,
        reversedAt: reversalTime,
        reversalReason: input.reason.trim(),
        reversedByUserId,
        notes: input.notes ? input.notes.trim() : undefined,
      },
      include: {
        rentRecord: true,
        member: true,
        recordedBy: true,
        reversedBy: true,
      },
    });

    // 4. Recalculate total amount paid from remaining non-reversed payments
    const activePayments = await tx.payment.findMany({
      where: {
        rentRecordId: targetPayment.rent_record_id,
        isReversed: false,
      },
      select: {
        amount: true,
      },
    });

    const newAmountPaidDecimal = activePayments.reduce(
      (acc, p) => acc.add(new Prisma.Decimal(p.amount)),
      new Prisma.Decimal(0)
    );

    // Ensure safe, non-negative balance
    const safeAmountPaidDecimal = Prisma.Decimal.max(newAmountPaidDecimal, new Prisma.Decimal(0));

    // 5. Determine revised rent status
    let revisedStatus: RentStatus;
    if (safeAmountPaidDecimal.greaterThanOrEqualTo(totalDueDecimal)) {
      revisedStatus = RentStatus.PAID;
    } else if (safeAmountPaidDecimal.greaterThan(0)) {
      revisedStatus = RentStatus.PARTIALLY_PAID;
    } else {
      // Status is PENDING or OVERDUE depending on due date
      const dueDate = new Date(rent.due_date);
      revisedStatus = dueDate < getTodayDate() ? RentStatus.OVERDUE : RentStatus.PENDING;
    }

    // 6. Atomically update rent record balance and status
    const updatedRent = await tx.rentRecord.update({
      where: { id: targetPayment.rent_record_id },
      data: {
        amountPaid: safeAmountPaidDecimal,
        status: revisedStatus,
      },
    });

    const balance = Math.max(0, Number(totalDueDecimal.sub(safeAmountPaidDecimal).toFixed(2)));

    return {
      payment: formatPaymentResponse(updatedPayment),
      reversal: {
        paymentId,
        reversedAt: reversalTime.toISOString(),
        reversalReason: input.reason.trim(),
        reversedByUserId,
        previousAmountPaid: Number(rent.amount_paid),
        newAmountPaid: Number(safeAmountPaidDecimal),
        totalDue: Number(totalDueDecimal),
        remainingBalance: balance,
        revisedRentStatus: revisedStatus,
      },
    };
  });
}

/**
 * List payment records with filtering and pagination
 */
export async function listPayments(params: ListPaymentsParams) {
  const where: Prisma.PaymentWhereInput = {};

  if (params.paymentMethod) {
    where.paymentMethod = params.paymentMethod;
  }

  if (params.memberId) {
    where.memberId = params.memberId;
  }

  if (params.rentRecordId) {
    where.rentRecordId = params.rentRecordId;
  }

  if (params.transactionReference) {
    where.transactionReference = { contains: params.transactionReference.trim() };
  }

  if (params.startDate || params.endDate) {
    where.paymentDate = {};
    if (params.startDate) {
      where.paymentDate.gte = new Date(params.startDate);
    }
    if (params.endDate) {
      where.paymentDate.lte = new Date(params.endDate);
    }
  }

  if (params.billingMonth || params.billingYear) {
    const rentWhere: Prisma.RentRecordWhereInput = {};
    if (params.billingMonth && params.billingYear) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = `${params.billingYear}-${padMonth}`;
    } else if (params.billingYear) {
      rentWhere.billingPeriod = { startsWith: `${params.billingYear}-` };
    } else if (params.billingMonth) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = { endsWith: `-${padMonth}` };
    }
    where.rentRecord = rentWhere;
  }

  const page = params.page || 1;
  const limit = params.limit || 10;
  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
      include: {
        member: true,
        rentRecord: true,
        recordedBy: true,
        reversedBy: true,
      },
    }),
  ]);

  return {
    records: records.map(formatPaymentResponse),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Retrieve complete details of a specific payment by ID
 */
export async function getPaymentById(paymentId: number) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      member: true,
      rentRecord: {
        include: {
          payments: {
            orderBy: { id: "asc" },
          },
        },
      },
      recordedBy: true,
      reversedBy: true,
    },
  });

  if (!payment) {
    throw new AppError("Payment record not found", 404, { paymentId }, "PAYMENT_NOT_FOUND");
  }

  return formatPaymentResponse(payment);
}

/**
 * Retrieve chronological payment history for a specific rent record
 */
export async function getRentPaymentHistory(rentRecordId: number) {
  const rentRecord = await prisma.rentRecord.findUnique({
    where: { id: rentRecordId },
    include: {
      member: true,
    },
  });

  if (!rentRecord) {
    throw new AppError("Rent record not found", 404, { rentRecordId }, "RENT_RECORD_NOT_FOUND");
  }

  const payments = await prisma.payment.findMany({
    where: { rentRecordId },
    orderBy: { id: "asc" },
    include: {
      recordedBy: true,
      reversedBy: true,
    },
  });

  return {
    rentRecord: {
      id: rentRecord.id,
      billingPeriod: rentRecord.billingPeriod,
      totalDue: Number(rentRecord.totalDue),
      amountPaid: Number(rentRecord.amountPaid),
      balance: Math.max(0, Number(rentRecord.totalDue) - Number(rentRecord.amountPaid)),
      status: rentRecord.status,
      dueDate: rentRecord.dueDate.toISOString().split("T")[0],
    },
    member: {
      id: rentRecord.member.id,
      fullName: rentRecord.member.fullName,
      phone: rentRecord.member.phone,
    },
    payments: payments.map(formatPaymentResponse),
  };
}

/**
 * Retrieve payment history for a specific member
 */
export async function getMemberPaymentHistory(
  memberId: number,
  params: { page?: number; limit?: number; billingMonth?: number; billingYear?: number }
) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
  });

  if (!member) {
    throw new AppError("Member not found", 404, { memberId }, "MEMBER_NOT_FOUND");
  }

  const where: Prisma.PaymentWhereInput = { memberId };

  if (params.billingMonth || params.billingYear) {
    const rentWhere: Prisma.RentRecordWhereInput = {};
    if (params.billingMonth && params.billingYear) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = `${params.billingYear}-${padMonth}`;
    } else if (params.billingYear) {
      rentWhere.billingPeriod = { startsWith: `${params.billingYear}-` };
    } else if (params.billingMonth) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = { endsWith: `-${padMonth}` };
    }
    where.rentRecord = rentWhere;
  }

  const page = params.page || 1;
  const limit = params.limit || 10;
  const skip = (page - 1) * limit;

  const [total, payments, summaryAggregate, latestPayment] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
      include: {
        rentRecord: true,
        recordedBy: true,
        reversedBy: true,
      },
    }),
    prisma.payment.aggregate({
      where: { memberId, isReversed: false },
      _sum: { amount: true },
    }),
    prisma.payment.findFirst({
      where: { memberId, isReversed: false },
      orderBy: { paymentDate: "desc" },
      select: { paymentDate: true },
    }),
  ]);

  return {
    member: {
      id: member.id,
      fullName: member.fullName,
      phone: member.phone,
      email: member.email,
      status: member.status,
    },
    summary: {
      totalPaymentsReceived: Number(summaryAggregate._sum.amount || 0),
      lastPaymentDate: latestPayment?.paymentDate
        ? (latestPayment.paymentDate instanceof Date
            ? latestPayment.paymentDate.toISOString().split("T")[0]
            : latestPayment.paymentDate)
        : null,
    },
    payments: payments.map(formatPaymentResponse),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Aggregates non-reversed payment metrics (collections by method, date, totals)
 */
export async function getPaymentSummary(params: PaymentSummaryParams) {
  const where: Prisma.PaymentWhereInput = {
    isReversed: false, // Strictly count only valid, non-reversed collections
  };

  if (params.paymentMethod) {
    where.paymentMethod = params.paymentMethod;
  }

  if (params.startDate || params.endDate) {
    where.paymentDate = {};
    if (params.startDate) {
      where.paymentDate.gte = new Date(params.startDate);
    }
    if (params.endDate) {
      where.paymentDate.lte = new Date(params.endDate);
    }
  }

  if (params.billingMonth || params.billingYear) {
    const rentWhere: Prisma.RentRecordWhereInput = {};
    if (params.billingMonth && params.billingYear) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = `${params.billingYear}-${padMonth}`;
    } else if (params.billingYear) {
      rentWhere.billingPeriod = { startsWith: `${params.billingYear}-` };
    } else if (params.billingMonth) {
      const padMonth = String(params.billingMonth).padStart(2, "0");
      rentWhere.billingPeriod = { endsWith: `-${padMonth}` };
    }
    where.rentRecord = rentWhere;
  }

  // Aggregate grouped by payment method
  const methodGroups = await prisma.payment.groupBy({
    by: ["paymentMethod"],
    where,
    _sum: {
      amount: true,
    },
    _count: {
      id: true,
    },
  });

  let totalCollected = 0;
  let paymentCount = 0;
  let cashCollection = 0;
  let upiCollection = 0;
  let bankTransferCollection = 0;
  let cardCollection = 0;
  let chequeCollection = 0;
  let otherCollection = 0;

  for (const group of methodGroups) {
    const amount = Number(group._sum.amount || 0);
    const count = group._count.id;
    totalCollected += amount;
    paymentCount += count;

    switch (group.paymentMethod) {
      case PaymentMethod.CASH:
        cashCollection += amount;
        break;
      case PaymentMethod.UPI:
        upiCollection += amount;
        break;
      case PaymentMethod.BANK_TRANSFER:
        bankTransferCollection += amount;
        break;
      case PaymentMethod.CARD:
        cardCollection += amount;
        break;
      case PaymentMethod.CHEQUE:
        chequeCollection += amount;
        break;
      case PaymentMethod.OTHER:
        otherCollection += amount;
        break;
    }
  }

  // Grouped by payment date
  const dateGroups = await prisma.payment.groupBy({
    by: ["paymentDate"],
    where,
    _sum: {
      amount: true,
    },
    _count: {
      id: true,
    },
    orderBy: {
      paymentDate: "desc",
    },
  });

  const collectionsByDate = dateGroups.map((g) => ({
    date: g.paymentDate.toISOString().split("T")[0],
    totalAmount: Number(g._sum.amount || 0),
    count: g._count.id,
  }));

  return {
    totalCollected: Number(totalCollected.toFixed(2)),
    paymentCount,
    cashCollection: Number(cashCollection.toFixed(2)),
    upiCollection: Number(upiCollection.toFixed(2)),
    bankTransferCollection: Number(bankTransferCollection.toFixed(2)),
    cardCollection: Number(cardCollection.toFixed(2)),
    chequeCollection: Number(chequeCollection.toFixed(2)),
    otherCollection: Number(otherCollection.toFixed(2)),
    collectionsByMethod: methodGroups.map((g) => ({
      method: g.paymentMethod,
      amount: Number(g._sum.amount || 0),
      count: g._count.id,
    })),
    collectionsByDate,
  };
}

/**
 * Builds downloadable PDF receipt buffer for a payment
 */
export async function getPaymentReceiptPdfBuffer(paymentId: number) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      member: true,
      recordedBy: true,
      reversedBy: true,
      rentRecord: {
        include: {
          bedAssignment: {
            include: {
              bed: {
                include: {
                  room: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    throw new AppError("Payment record not found", 404, { paymentId }, "PAYMENT_NOT_FOUND");
  }

  const receiptNumber = `SN-RCP-${String(payment.id).padStart(6, "0")}`;
  const totalRentDue = Number(payment.rentRecord.totalDue);
  const amountPaidSoFar = Number(payment.rentRecord.amountPaid);
  const remainingBalance = Math.max(0, Number((totalRentDue - amountPaidSoFar).toFixed(2)));

  const receiptData: ReceiptData = {
    paymentId: payment.id,
    receiptNumber,
    propertyName: "StayNest – Bengaluru Main Branch",
    propertyAddress: "Bengaluru, Karnataka, India",
    memberName: payment.member.fullName,
    memberPhone: payment.member.phone,
    roomNumber: payment.rentRecord.bedAssignment.bed.room.roomNumber,
    bedCode: payment.rentRecord.bedAssignment.bed.bedCode,
    billingPeriod: payment.rentRecord.billingPeriod,
    totalRentDue,
    paymentAmount: Number(payment.amount),
    paymentMethod: payment.paymentMethod,
    transactionReference: payment.transactionReference,
    paymentDate: payment.paymentDate.toISOString().split("T")[0],
    amountPaidSoFar,
    remainingBalance,
    rentStatus: payment.rentRecord.status,
    isReversed: payment.isReversed,
    reversedAt: payment.reversedAt ? payment.reversedAt.toISOString().split("T")[0] : null,
    reversalReason: payment.reversalReason,
    recordedByUserName: payment.recordedBy?.name || "StayNest Owner",
    generatedAt: new Date().toISOString(),
  };

  const pdfBuffer = await generatePaymentReceiptPdf(receiptData);
  const filename = `StayNest_Receipt_${receiptNumber}.pdf`;

  return { pdfBuffer, filename };
}
