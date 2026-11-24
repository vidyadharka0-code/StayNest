import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { sendError } from "../utils/response.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export const errorHandler: ErrorRequestHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  // 1. AppError (operational/controlled)
  if (err instanceof AppError) {
    logger.warn(`Operational Error [${err.statusCode}]: ${err.message}`, {
      path: req.originalUrl,
      method: req.method,
      details: err.details,
      code: err.code,
    });
    sendError(res, err.message, err.statusCode, err.details, err.code);
    return;
  }

  // 2. Prisma Known Request Errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logger.warn(`Prisma Known Error [${err.code}]: ${err.message}`, {
      code: err.code,
      meta: err.meta,
    });

    switch (err.code) {
      case "P2002": {
        const target = (err.meta?.target as string[]) || "field";
        sendError(res, `A record with this ${target} already exists.`, 409, { target }, "DUPLICATE_ENTRY");
        return;
      }
      case "P2025":
        sendError(res, "The requested record was not found.", 404, undefined, "RECORD_NOT_FOUND");
        return;
      case "P2003":
        sendError(res, "Foreign key constraint failed.", 400, { field: err.meta?.field_name }, "FOREIGN_KEY_VIOLATION");
        return;
      default:
        sendError(res, "A database error occurred.", 500, undefined, err.code);
        return;
    }
  }

  // 3. Prisma Validation Errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    logger.warn("Prisma Validation Error", { message: err.message });
    sendError(res, "Invalid data provided to database query.", 400, undefined, "DATABASE_VALIDATION_ERROR");
    return;
  }

  // 4. Bad JSON payload
  if (err instanceof SyntaxError && "body" in err) {
    logger.warn("Malformed JSON in request body", { message: err.message });
    sendError(res, "Malformed JSON in request body.", 400, undefined, "BAD_REQUEST_SYNTAX");
    return;
  }

  // 5. Unhandled / Unexpected Errors
  logger.error("Unhandled Internal Server Error", {
    message: err.message,
    stack: env.NODE_ENV === "development" ? err.stack : undefined,
    path: req.originalUrl,
    method: req.method,
  });

  const message = env.NODE_ENV === "production" ? "Internal Server Error" : err.message;
  const details = env.NODE_ENV === "development" ? { stack: err.stack } : undefined;

  sendError(res, message, 500, details, "INTERNAL_SERVER_ERROR");
};
