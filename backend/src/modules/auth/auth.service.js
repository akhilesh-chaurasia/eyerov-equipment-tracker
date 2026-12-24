const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const User = require('./user.model');
const AppError = require('../../utils/AppError');

const toProfile = (u) => ({ id: u.id, name: u.name, email: u.email });

exports.login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }
  const token = jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
  return { token, user: toProfile(user) };
};

exports.getProfile = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Please sign in again.');
  return toProfile(user);
};

exports.verifyToken = (token) => jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
