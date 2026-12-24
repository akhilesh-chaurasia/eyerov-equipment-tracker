const service = require('./equipment.service');

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

exports.list = async (req, res) => res.json({ success: true, ...(await service.list(req.valid.query)) });
exports.stats = async (req, res) => ok(res, await service.stats());
exports.get = async (req, res) => ok(res, await service.get(req.valid.params.id));
exports.create = async (req, res) => ok(res, await service.create(req.valid.body), 201);
exports.update = async (req, res) => ok(res, await service.update(req.valid.params.id, req.valid.body));
exports.remove = async (req, res) => ok(res, await service.remove(req.valid.params.id));
