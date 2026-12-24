const Equipment = require('./equipment.model');
const statuses = require('../../constants/equipmentStatuses');
const events = require('../../constants/socketEvents');
const socket = require('../../config/socket');
const AppError = require('../../utils/AppError');

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const found = (doc) => {
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Equipment not found.');
  return doc;
};

exports.list = async ({ page, limit, search, type, status, sortBy, sortOrder }) => {
  const filter = {};
  if (status) filter.status = status;
  if (type) filter.type = new RegExp(`^${escape(type)}$`, 'i');
  if (search) {
    const term = new RegExp(escape(search), 'i');
    filter.$or = [{ name: term }, { type: term }];
  }
  const order = sortOrder === 'asc' ? 1 : -1;
  const [data, total] = await Promise.all([
    Equipment.find(filter).sort({ [sortBy]: order, _id: order }).skip((page - 1) * limit).limit(limit),
    Equipment.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

exports.stats = async () => {
  const rows = await Equipment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const result = { total: 0, ...Object.fromEntries(statuses.map((s) => [s, 0])) };
  for (const { _id, count } of rows) {
    result[_id] = count;
    result.total += count;
  }
  return result;
};

exports.get = async (id) => found(await Equipment.findById(id));

// Events are emitted only after the database write has succeeded.
exports.create = async (input) => {
  const equipment = await Equipment.create(input);
  socket.emit(events.CREATED, { equipment });
  return equipment;
};

exports.update = async (id, changes) => {
  const equipment = found(await Equipment.findById(id));
  const previousStatus = equipment.status;
  equipment.set(changes);
  await equipment.save();
  socket.emit(events.UPDATED, {
    equipment, previousStatus, statusChanged: previousStatus !== equipment.status,
  });
  return equipment;
};

exports.remove = async (id) => {
  found(await Equipment.findByIdAndDelete(id));
  socket.emit(events.DELETED, { id });
  return { id };
};
