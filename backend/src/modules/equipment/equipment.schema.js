const { z } = require('zod');
const statuses = require('../../constants/equipmentStatuses');

const fields = {
  name: z.string().trim().min(2).max(100),
  type: z.string().trim().min(2).max(60),
  status: z.enum(statuses),
};

exports.create = z.object({ ...fields, status: fields.status.default('available') }).strict();
exports.update = z.object(fields).partial().strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
exports.params = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });
exports.list = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  type: z.string().trim().max(60).optional(),
  status: fields.status.optional(),
  sortBy: z.enum(['name', 'type', 'status', 'createdAt', 'updatedAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
