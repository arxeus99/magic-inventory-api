import { z } from "zod";

/**
 * Forma de una MatchAction validada con zod — compartida entre el controller HTTP
 * (POST /matches/:id/actions) y el servidor de sockets (evento "match:action"), para
 * que ambas entradas validen exactamente igual antes de llegar al reducer de dominio.
 */
const zoneNameSchema = z.enum(["library", "hand", "battlefield", "graveyard", "exile", "command"]);
const positionSchema = z.object({ x: z.number(), y: z.number() });

export const matchActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("draw"), count: z.number().int().positive().optional() }),
  z.object({ type: z.literal("mulligan") }),
  z.object({
    type: z.literal("move"),
    instanceId: z.string().min(1),
    from: zoneNameSchema,
    to: zoneNameSchema,
    toTop: z.boolean().optional(),
    position: positionSchema.optional(),
  }),
  z.object({ type: z.literal("toggleTap"), instanceId: z.string().min(1) }),
  z.object({ type: z.literal("untapAll") }),
  z.object({ type: z.literal("shuffleLibrary") }),
  z.object({ type: z.literal("lifeDelta"), amount: z.number().int() }),
  z.object({ type: z.literal("nextTurn") }),
  z.object({
    type: z.literal("adjustCounter"),
    instanceId: z.string().min(1),
    kind: z.enum(["plusOne", "generic"]),
    delta: z.number().int(),
  }),
  z.object({ type: z.literal("reposition"), instanceId: z.string().min(1), x: z.number(), y: z.number() }),
  z.object({
    type: z.literal("resolveLookAtTop"),
    peekedIds: z.array(z.string().min(1)),
    decisions: z.record(z.enum(["top", "bottom", "graveyard"])),
  }),
  z.object({ type: z.literal("createToken"), cardId: z.string().min(1) }),
]);
