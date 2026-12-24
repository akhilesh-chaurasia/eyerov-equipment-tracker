const statuses = require('../constants/equipmentStatuses');

const id = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const query = (name, schema = { type: 'string' }) => ({ name, in: 'query', schema });
const body = (schema, example) => ({ required: true, content: { 'application/json': { schema, example } } });
const json = (description, example) => ({ description, content: { 'application/json': { example } } });
const fail = (code, message) => json(message, { success: false, error: { code, message } });
const item = { _id: '665f1c2ab1e4a7d9c3f0a111', name: 'Tuna ROV', type: 'ROV', status: 'available',
  createdAt: '2026-01-10T09:00:00.000Z', updatedAt: '2026-01-10T09:00:00.000Z' };
const op = (summary, data = {}, extra = {}, status = 200, includeNotFound = true) => {
  const responses = {
    [status]: json('Success', { success: true, data }),
    400: fail('VALIDATION_ERROR', 'Please check the submitted data.'),
    401: fail('UNAUTHORIZED', 'Please sign in again.'),
    500: fail('INTERNAL_ERROR', 'Something went wrong.'),
  };
  if (includeNotFound) responses[404] = fail('NOT_FOUND', 'Resource not found.');
  return { summary, responses, ...extra };
};
const equipment = {
  type: 'object',
  properties: { name: { type: 'string' }, type: { type: 'string' }, status: { type: 'string', enum: statuses } },
};

module.exports = {
  openapi: '3.0.3',
  info: { title: 'EyeROV Equipment Tracker API', version: '1.0.0' },
  servers: [{ url: '/' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
  security: [{ bearer: [] }],
  paths: {
    '/api/v1/auth/login': { post: {
      summary: 'Sign in',
      security: [],
      requestBody: body(
        { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } },
        { email: 'demo@eyerov.example', password: 'EyeROV-demo-2026' }
      ),
      responses: {
        200: json('Success', { success: true, data: { token: '<jwt>', user: { id: '...', name: 'Demo Operator', email: 'demo@eyerov.example' } } }),
        400: fail('VALIDATION_ERROR', 'Please check the submitted data.'),
        401: fail('INVALID_CREDENTIALS', 'Incorrect email or password.'),
        429: fail('RATE_LIMITED', 'Too many attempts. Try again later.'),
      },
    } },
    '/api/v1/auth/me': { get: op('Current user', { id: '...', name: 'Demo Operator', email: 'demo@eyerov.example' }, {}, 200, false) },
    '/api/v1/auth/logout': { post: op('Log out (client discards token)', {}, {}, 200, false) },
    '/api/v1/equipment': {
      get: {
        summary: 'List equipment (paginated, searchable, filterable, sortable)',
        parameters: [
          query('page', { type: 'integer', minimum: 1 }),
          query('limit', { type: 'integer', minimum: 1, maximum: 100 }),
          query('search'),
          query('type'),
          query('status', { type: 'string', enum: statuses }),
          query('sortBy', { type: 'string', enum: ['name', 'type', 'status', 'createdAt', 'updatedAt'] }),
          query('sortOrder', { type: 'string', enum: ['asc', 'desc'] }),
        ],
        responses: {
          200: json('Success', { success: true, data: [item], meta: { page: 1, limit: 10, total: 1, totalPages: 1 } }),
          400: fail('VALIDATION_ERROR', 'Please check the submitted data.'),
          401: fail('UNAUTHORIZED', 'Please sign in again.'),
        },
      },
      post: op('Create equipment', item, { requestBody: body({ ...equipment, required: ['name', 'type'] }, { name: 'Tuna ROV', type: 'ROV' }) }, 201, false),
    },
    '/api/v1/equipment/stats': { get: op('Dashboard counts', { total: 1, available: 1, in_use: 0, maintenance: 0, offline: 0 }, {}, 200, false) },
    '/api/v1/equipment/{id}': {
      get: op('Get one equipment item', item, { parameters: [id] }),
      patch: op('Update equipment or status', { ...item, status: 'in_use' }, { parameters: [id], requestBody: body(equipment, { status: 'in_use' }) }),
      delete: {
        summary: 'Delete equipment',
        parameters: [id],
        responses: {
          200: json('Success', { success: true, data: { id: item._id } }),
          401: fail('UNAUTHORIZED', 'Please sign in again.'),
          404: fail('NOT_FOUND', 'Equipment not found.'),
        },
      },
    },
    '/health': { get: { summary: 'Health check', security: [], responses: { 200: json('Healthy', { success: true, data: { database: 'up' } }), 503: json('Database unavailable', { success: false, data: { database: 'down' } }) } } },
  },
};
