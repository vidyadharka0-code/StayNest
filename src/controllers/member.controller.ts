import { Request, Response, NextFunction } from "express";
import {
  registerMember,
  getMembersList,
  getMemberProfile,
  updateMember,
  updateMemberStatus,
} from "../services/member.service.js";
import {
  sendMemberInvitation,
  revokeMemberInvitation,
  getMemberAccountStatus,
  updateMemberAccountStatus,
} from "../services/accountActivation.service.js";
import { sendSuccess } from "../utils/response.js";
import { MemberStatus } from "@prisma/client";

export async function createMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const member = await registerMember(req.body);
    sendSuccess(res, { member }, "Member registered successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function listMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = req.query as any;
    const result = await getMembersList(query);
    sendSuccess(res, result, "Members retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const member = await getMemberProfile(memberId);
    sendSuccess(res, { member }, "Member profile retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function patchMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const member = await updateMember(memberId, req.body);
    sendSuccess(res, { member }, "Member updated successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function patchMemberStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const status = req.body.status as MemberStatus;
    const member = await updateMemberStatus(memberId, status);
    sendSuccess(res, { member }, `Member status updated to ${status} successfully`, 200);
  } catch (error) {
    next(error);
  }
}

export async function sendInvitation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await sendMemberInvitation(memberId, { actorUserId: req.user!.id });
    sendSuccess(res, result, "Activation invitation sent successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function resendInvitation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await sendMemberInvitation(memberId, { resend: true, actorUserId: req.user!.id });
    sendSuccess(res, result, "Activation invitation resent successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function revokeInvitation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await revokeMemberInvitation(memberId);
    sendSuccess(res, result, result.message, 200);
  } catch (error) {
    next(error);
  }
}

export async function getAccountStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await getMemberAccountStatus(memberId);
    sendSuccess(res, result, "Member account status retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function patchAccountStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await updateMemberAccountStatus(memberId, req.body.action, req.user!.id);
    sendSuccess(res, result, result.message, 200);
  } catch (error) {
    next(error);
  }
}
