const service = require('./auth.service');

exports.login = async (req, res) => res.json({ success: true, data: await service.login(req.valid.body) });
exports.me = async (req, res) => res.json({ success: true, data: await service.getProfile(req.userId) });
exports.logout = (req, res) => res.json({ success: true, data: {} });
