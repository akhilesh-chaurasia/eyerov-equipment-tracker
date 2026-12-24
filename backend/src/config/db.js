const mongoose = require('mongoose');

exports.connect = (uri) => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
exports.disconnect = () => mongoose.disconnect();
exports.isReady = () => mongoose.connection.readyState === 1;
