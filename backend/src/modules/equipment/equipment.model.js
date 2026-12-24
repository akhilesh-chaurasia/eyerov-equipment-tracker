const { Schema, model } = require('mongoose');
const statuses = require('../../constants/equipmentStatuses');

const schema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  type: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  status: { type: String, required: true, enum: statuses, default: 'available' },
}, { timestamps: true });

schema.index({ status: 1, type: 1 });

module.exports = model('Equipment', schema);
