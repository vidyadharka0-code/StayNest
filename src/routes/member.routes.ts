import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createMember,
  listMembers,
  getMember,
  patchMember,
  patchMemberStatus,
  sendInvitation,
  resendInvitation,
  revokeInvitation,
  getAccountStatus,
  patchAccountStatus,
} from "../controllers/member.controller.js";
import { getMemberPayments } from "../controllers/payment.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createMemberSchema,
  updateMemberSchema,
  updateMemberStatusSchema,
  memberIdParamSchema,
  listMembersQuerySchema,
} from "../validators/member.validators.js";
import { memberAccountStatusActionSchema } from "../validators/auth.validators.js";

const router = Router();

// All member management endpoints require authenticated OWNER access
router.use(authenticate, requireRole(UserRole.OWNER));

// POST /api/members - Register a new PG member (no automatic bed allocation in Phase 5A)
router.post("/", validateRequest({ body: createMemberSchema }), createMember);

// GET /api/members - Paginated listing with search, filtering, and sorting
router.get("/", validateRequest({ query: listMembersQuerySchema }), listMembers);

// Member Account Invitation & Lifecycle Management (OWNER role)
router.post(
  "/:memberId/invitation",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  sendInvitation
);

router.post(
  "/:memberId/invitation/resend",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  resendInvitation
);

router.delete(
  "/:memberId/invitation",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  revokeInvitation
);

router.get(
  "/:memberId/account-status",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  getAccountStatus
);

router.patch(
  "/:memberId/account-status",
  validateRequest({
    params: memberIdParamSchema,
    body: memberAccountStatusActionSchema,
    paramStatusCode: 404,
  }),
  patchAccountStatus
);

// GET /api/members/:memberId - Detailed profile with assignment history
router.get(
  "/:memberId",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  getMember
);

// GET /api/members/:memberId/payments - Payment history for this member
router.get(
  "/:memberId/payments",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  getMemberPayments
);

// PATCH /api/members/:memberId - Update editable profile fields
router.patch(
  "/:memberId",
  validateRequest({ params: memberIdParamSchema, body: updateMemberSchema, paramStatusCode: 404 }),
  patchMember
);

// PATCH /api/members/:memberId/status - Activate or deactivate member (prevents deactivation if bed active)
router.patch(
  "/:memberId/status",
  validateRequest({ params: memberIdParamSchema, body: updateMemberStatusSchema, paramStatusCode: 404 }),
  patchMemberStatus
);

export default router;
