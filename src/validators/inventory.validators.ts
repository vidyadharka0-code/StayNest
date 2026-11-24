import { z } from "zod";

export const floorIdParamSchema = z.object({
  floorId: z.coerce.number().int().positive("Invalid floor ID"),
});

export const roomIdParamSchema = z.object({
  roomId: z.coerce.number().int().positive("Invalid room ID"),
});

export const bedIdParamSchema = z.object({
  bedId: z.coerce.number().int().positive("Invalid bed ID"),
});
