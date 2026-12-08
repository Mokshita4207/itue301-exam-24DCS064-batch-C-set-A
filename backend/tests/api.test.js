const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const app = require('../server');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

let server;
let baseUrl;
let customerToken;
let otherCustomerToken;
let agentToken;
let operationalHubId;
let inactiveHubId;
let bookedParcelId;
let bookedParcelTrackingId;
let cancelParcelId;

const testRunId = Date.now();
const customerEmail = `test_cust_${testRunId}@swiftparcel.test`;
const otherEmail = `test_other_${testRunId}@swiftparcel.test`;
const agentEmail = `test_agent_${testRunId}@swiftparcel.test`;

const request = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const start = performance.now();
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const elapsedMs = performance.now() - start;
  const data = await res.json();
  return { status: res.status, headers: res.headers, data, elapsedMs };
};

describe('SwiftParcel API Integration Tests', () => {
  before(async () => {
    await mongoose.connect(process.env.MONGO_URI);

    // Ensure seeded hubs exist
    const opHub = await Hub.findOne({ isOperational: true });
    const inHub = await Hub.findOne({ isOperational: false });
    assert.ok(opHub, 'Operational hub must exist (run npm run seed)');
    assert.ok(inHub, 'Non-operational hub must exist (run npm run seed)');
    operationalHubId = opHub._id.toString();
    inactiveHubId = inHub._id.toString();

    // Create an agent user directly in DB for agent-role tests
    const hashedPassword = await bcrypt.hash('AgentPass123', 10);
    await Customer.create({
      name: 'Test Agent',
      email: agentEmail,
      password: hashedPassword,
      phone: '9999999999',
      role: 'agent',
    });

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    // Clean up test records
    const testUsers = await Customer.find({
      email: { $in: [customerEmail, otherEmail, agentEmail] },
    }).select('_id');
    const userIds = testUsers.map((u) => u._id);
    await Parcel.deleteMany({ customerId: { $in: userIds } });
    await Customer.deleteMany({ _id: { $in: userIds } });

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  });

  it('registers a customer, ignores client-supplied role, and rejects duplicate email with 409', async () => {
    const res = await request('POST', '/api/v1/auth/register', {
      name: 'Test Customer',
      email: customerEmail,
      password: 'Password123',
      phone: '9876543210',
      role: 'agent',
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(res.data.customer.role, 'customer');
    assert.equal(res.data.customer.password, undefined);

    const dup = await request('POST', '/api/v1/auth/register', {
      name: 'Duplicate',
      email: customerEmail,
      password: 'Password123',
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.success, false);
  });

  it('logs in customer and agent, and rejects invalid password with 401', async () => {
    const badLogin = await request('POST', '/api/v1/auth/login', {
      email: customerEmail,
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    const custLogin = await request('POST', '/api/v1/auth/login', {
      email: customerEmail,
      password: 'Password123',
    });
    assert.equal(custLogin.status, 200);
    assert.ok(custLogin.data.token);
    customerToken = custLogin.data.token;

    await request('POST', '/api/v1/auth/register', {
      name: 'Other Customer',
      email: otherEmail,
      password: 'Password123',
    });
    const otherLogin = await request('POST', '/api/v1/auth/login', {
      email: otherEmail,
      password: 'Password123',
    });
    otherCustomerToken = otherLogin.data.token;

    const agLogin = await request('POST', '/api/v1/auth/login', {
      email: agentEmail,
      password: 'AgentPass123',
    });
    assert.equal(agLogin.status, 200);
    assert.equal(agLogin.data.customer.role, 'agent');
    agentToken = agLogin.data.token;
  });

  it('caches GET /api/v1/hubs with MISS then HIT and invalidates on PATCH /api/v1/hubs/:id', async () => {
    const first = await request('GET', '/api/v1/hubs');
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('x-cache'), 'MISS');
    assert.ok(first.data.hubs.length >= 3);

    const second = await request('GET', '/api/v1/hubs');
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-cache'), 'HIT');

    // Customer cannot update hub (403)
    const forbidden = await request(
      'PATCH',
      `/api/v1/hubs/${operationalHubId}`,
      { isOperational: true },
      customerToken
    );
    assert.equal(forbidden.status, 403);

    // Agent updates hub -> invalidates cache
    const updated = await request(
      'PATCH',
      `/api/v1/hubs/${operationalHubId}`,
      { isOperational: true },
      agentToken
    );
    assert.equal(updated.status, 200);

    const afterUpdate = await request('GET', '/api/v1/hubs');
    assert.equal(afterUpdate.headers.get('x-cache'), 'MISS');
  });

  it('validates parcel payload, rejects non-operational hub, calculates server-side charge, and returns 201 before 2s notify', async () => {
    // Missing auth -> 401
    const noAuth = await request('POST', '/api/v1/parcels', {
      originHubId: operationalHubId,
      destinationCity: 'Pune',
      weightKg: 2,
      serviceType: 'standard',
    });
    assert.equal(noAuth.status, 401);

    // Invalid weight -> 400
    const badWeight = await request(
      'POST',
      '/api/v1/parcels',
      {
        originHubId: operationalHubId,
        destinationCity: 'Pune',
        weightKg: 50,
        serviceType: 'standard',
      },
      customerToken
    );
    assert.equal(badWeight.status, 400);

    // Non-operational hub -> 400
    const inactive = await request(
      'POST',
      '/api/v1/parcels',
      {
        originHubId: inactiveHubId,
        destinationCity: 'Pune',
        weightKg: 2,
        serviceType: 'standard',
      },
      customerToken
    );
    assert.equal(inactive.status, 400);

    // Invalid ObjectId -> 400 CastError
    const badId = await request(
      'POST',
      '/api/v1/parcels',
      {
        originHubId: 'not-an-object-id',
        destinationCity: 'Pune',
        weightKg: 2,
        serviceType: 'standard',
      },
      customerToken
    );
    assert.equal(badId.status, 400);

    // Valid express booking: weight 2.5 => (50 + 50) * 1.5 = 150, ignoring client charge 1
    const booked = await request(
      'POST',
      '/api/v1/parcels',
      {
        originHubId: operationalHubId,
        destinationCity: 'Pune',
        weightKg: 2.5,
        serviceType: 'express',
        charge: 1,
      },
      customerToken
    );
    assert.equal(booked.status, 201);
    assert.equal(booked.data.parcel.charge, 150);
    assert.ok(booked.data.parcel.trackingId.startsWith('SP'));
    assert.ok(booked.elapsedMs < 1500, 'POST /parcels should respond before 2s notification finishes');
    bookedParcelId = booked.data.parcel._id;
    bookedParcelTrackingId = booked.data.parcel.trackingId;

    // Book a second parcel for cancellation test
    const secondBook = await request(
      'POST',
      '/api/v1/parcels',
      {
        originHubId: operationalHubId,
        destinationCity: 'Jaipur',
        weightKg: 1,
        serviceType: 'standard',
      },
      customerToken
    );
    assert.equal(secondBook.status, 201);
    assert.equal(secondBook.data.parcel.charge, 70);
    cancelParcelId = secondBook.data.parcel._id;

    // Wait 2.1s so async EventEmitter finishes cleanly before after() disconnects Mongoose
    await new Promise((r) => setTimeout(r, 2100));
  });

  it('lists customer parcels with populated originHubId sorted newest first', async () => {
    const res = await request('GET', '/api/v1/parcels/my', null, customerToken);
    assert.equal(res.status, 200);
    assert.equal(res.data.parcels.length, 2);
    assert.equal(res.data.parcels[0]._id, cancelParcelId);
    assert.ok(res.data.parcels[0].originHubId.name);
    assert.ok(res.data.parcels[0].originHubId.city);
  });

  it('enforces owner-only cancellation on booked parcels', async () => {
    const wrongOwner = await request(
      'PATCH',
      `/api/v1/parcels/${cancelParcelId}/cancel`,
      null,
      otherCustomerToken
    );
    assert.equal(wrongOwner.status, 403);

    const cancelled = await request(
      'PATCH',
      `/api/v1/parcels/${cancelParcelId}/cancel`,
      null,
      customerToken
    );
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.parcel.status, 'cancelled');

    const alreadyCancelled = await request(
      'PATCH',
      `/api/v1/parcels/${cancelParcelId}/cancel`,
      null,
      customerToken
    );
    assert.equal(alreadyCancelled.status, 400);
  });

  it('enforces agent-only sequential status progression', async () => {
    const forbidden = await request(
      'PATCH',
      `/api/v1/parcels/${bookedParcelTrackingId}/status`,
      { status: 'in-transit' },
      customerToken
    );
    assert.equal(forbidden.status, 403);

    // Skipping a step -> 400
    const skipped = await request(
      'PATCH',
      `/api/v1/parcels/${bookedParcelId}/status`,
      { status: 'delivered' },
      agentToken
    );
    assert.equal(skipped.status, 400);

    // Valid sequential progression
    const step1 = await request(
      'PATCH',
      `/api/v1/parcels/${bookedParcelTrackingId}/status`,
      { status: 'in-transit' },
      agentToken
    );
    assert.equal(step1.status, 200);
    assert.equal(step1.data.parcel.status, 'in-transit');

    const step2 = await request(
      'PATCH',
      `/api/v1/parcels/${bookedParcelTrackingId}/status`,
      { status: 'out-for-delivery' },
      agentToken
    );
    assert.equal(step2.status, 200);

    const step3 = await request(
      'PATCH',
      `/api/v1/parcels/${bookedParcelTrackingId}/status`,
      { status: 'delivered' },
      agentToken
    );
    assert.equal(step3.status, 200);
    assert.equal(step3.data.parcel.status, 'delivered');
  });
});
