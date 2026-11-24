import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";
import { AppError } from "../utils/appError.js";

interface RequestSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
  paramStatusCode?: number;
}

export function validateRequest(schemas: RequestSchemas) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.query) {
        req.query = (await schemas.query.parseAsync(req.query)) as Request["query"];
      }
      if (schemas.params) {
        req.params = (await schemas.params.parseAsync(req.params)) as Request["params"];
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }));
        const isParamError = schemas.params && !schemas.body && !schemas.query;
        const statusCode = isParamError && schemas.paramStatusCode ? schemas.paramStatusCode : 400;
        const message = statusCode === 404 ? "Requested resource not found" : "Validation failed";
        const code = statusCode === 404 ? "RESOURCE_NOT_FOUND" : "VALIDATION_ERROR";
        next(new AppError(message, statusCode, issues, code));
      } else {
        next(error);
      }
    }
  };
}
