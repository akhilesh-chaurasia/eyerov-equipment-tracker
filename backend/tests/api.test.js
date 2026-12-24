const uri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/eyerov_test';
if (!new URL(uri).pathname.endsWith('_test')) throw new Error('Test database name must end in _test');
Object.assign(process.env, { NODE_ENV: 'test', MONGODB_URI: uri, JWT_SECRET: 'x'.repeat(32) });

const http = require('http');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { io: connectClient } = require('socket.io-client');
const app = require('../src/app');
const db = require('../src/config/db');
const socket = require('../src/config/socket');
const User = require('../src/modules/auth/user.model');

let server, io, url, token, client;
const BASE = '/api/v1/equipment';
const api = (method, path = '') => request(server)[method](BASE + path).set('Authorization', `Bearer ${token}`);
const next = (event) => new Promise((resolve) => client.once(event, resolve));
const connect = (auth) => connectClient(url, { auth, transports: ['websocket'], reconnection: false });

beforeAll(async () => {
  await db.connect(uri);
  await mongoose.connection.dropDatabase();
  await User.create({ name: 'Test', email: 't@example.com', passwordHash: await bcrypt.hash('pass-123', 4) });
  server = http.createServer(app);
  io = socket.init(server);
  await new Promise((r) => server.listen(0, r));
  url = `http://localhost:${server.address().port}`;
  const res = await request(server).post('/api/v1/auth/login').send({ email: 't@example.com', password: 'pass-123' });
  token = res.body.data.token;
  client = connect({ token });
  await next('connect');
});

afterAll(async () => {
  client.close();
  await new Promise((r) => io.close(r));
  await db.disconnect();
});

test('auth: safe profile, wrong password, bad token', async () => {
  const me = await request(server).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
  expect(me.body.data.email).toBe('t@example.com');
  expect(JSON.stringify(me.body)).not.toContain('passwordHash');
  const bad = await request(server).post('/api/v1/auth/login').send({ email: 't@example.com', password: 'no' });
  expect(bad.status).toBe(401);
  expect((await request(server).post('/api/v1/auth/logout').set('Authorization', `Bearer ${token}`)).status).toBe(200);
  expect((await request(server).get(BASE)).status).toBe(401);
  expect((await request(server).get(BASE).set('Authorization', 'Bearer junk')).status).toBe(401);
});

test('unauthenticated socket is rejected', async () => {
  const anon = connect({});
  const err = await new Promise((r) => anon.once('connect_error', r));
  expect(err.message).toBe('UNAUTHORIZED');
  anon.close();
});

test('rejects invalid input and ids', async () => {
  for (const body of [{}, { name: 'a', type: 'ROV' }, { name: 'Unit', type: ' ' },
    { name: 'Unit', type: 'ROV', status: 'broken' },
    { name: 'Unit', type: 'ROV', extraField: 'nope' }]) {
    expect((await api('post').send(body)).status).toBe(400);
  }
  expect((await api('get', '/nope')).status).toBe(404);
  expect((await api('get', `/${'0'.repeat(24)}`)).status).toBe(404);
  expect((await api('delete', `/${'0'.repeat(24)}`)).status).toBe(404);
  expect((await api('get', '?limit=500')).status).toBe(400);
  expect((await api('get', '?sortBy=invalid')).status).toBe(400);
});

test('CRUD, events, list and stats', async () => {
  const secondClient = connect({ token });
  await new Promise((r) => secondClient.once('connect', r));
  try {
    const created = next('equipment:created');
    const createdTab2 = new Promise((r) => secondClient.once('equipment:created', r));
    const res = await api('post').send({ name: ' Tuna ROV ', type: 'ROV' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Tuna ROV', status: 'available' });
    const id = res.body.data._id;
    expect((await created).equipment._id).toBe(id);
    expect((await createdTab2).equipment._id).toBe(id);
    await api('post').send({ name: 'Sonar A', type: 'Sonar', status: 'offline' });

    expect((await api('patch', `/${id}`).send({})).status).toBe(400);

    const updated = next('equipment:updated');
    await api('patch', `/${id}`).send({ status: 'in_use' });
    expect(await updated).toMatchObject({ previousStatus: 'available', statusChanged: true });

    const editEvent = next('equipment:updated');
    const edit = await api('patch', `/${id}`).send({ name: 'Tuna 2', type: 'Inspection ROV' });
    expect(edit.body.data).toMatchObject({ name: 'Tuna 2', type: 'Inspection ROV', status: 'in_use' });
    expect(await editEvent).toMatchObject({ previousStatus: 'in_use', statusChanged: false });
    expect((await api('get', `/${id}`)).body.data.name).toBe('Tuna 2');

    expect((await api('get', '?search=tuna&status=in_use')).body.data).toHaveLength(1);
    expect((await api('get', '?type=sonar')).body.data).toHaveLength(1);
    expect((await api('get', '?search=.*')).body.data).toHaveLength(0);
    const page = await api('get', '?limit=1&page=2&sortBy=name&sortOrder=asc');
    expect(page.body.meta).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });
    expect(page.body.data[0].name).toBe('Tuna 2');
    expect((await api('get', '/stats')).body.data)
      .toEqual({ total: 2, available: 0, in_use: 1, maintenance: 0, offline: 1 });

    const deleted = next('equipment:deleted');
    expect((await api('delete', `/${id}`)).status).toBe(200);
    expect(await deleted).toEqual({ id });
    expect((await api('get', `/${id}`)).status).toBe(404);
  } finally {
    secondClient.close();
  }
});
