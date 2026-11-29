import { UserRole } from "@prisma/client";
import { AccountStatus, AuthenticatedUser } from "./auth.types.js";

export { AccountStatus, AuthenticatedUser };

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
