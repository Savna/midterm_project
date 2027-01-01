const express = require('express');
const cors = require('cors');
const path = require('path');
const { createHash, randomBytes, scryptSync, timingSafeEqual } = require('crypto');
const { connectDatabase, getDatabase, closeDatabase } = require('./db');
const { initializeDatabase } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;
let databaseReady;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function initializeAppDatabase() {
  if (!databaseReady) {
    databaseReady = connectDatabase()
      .then(database => initializeDatabase(database))
      .catch(error => {
        databaseReady = undefined;
        throw error;
      });
  }
  return databaseReady;
}

app.get('/', (req, res) => {
  ok(res, { name: 'MGM ISP API', status: 'ok' });
});

app.use('/api', asyncRoute(async (req, res, next) => {
  await initializeAppDatabase();
  next();
}));

function ok(res, data) {
  res.json({ success: true, data });
}

function fail(res, message, code = 500) {
  res.status(code).json({ success: false, message });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function collection(name) {
  return getDatabase().collection(name);
}

const rolePermissions = {
  Customer: {
    dashboard: ['read'],
    customers: ['read', 'update'],
    packages: ['read'],
    subscriptions: ['read'],
    payments: ['read'],
    invoices: ['read'],
    complaints: ['read', 'create', 'update']
  }
};

function hasPermission(role, resource, action) {
  if (role === 'Admin') return true;
  if (resource === 'dashboard' && action === 'read') return true;
  if (resource === 'customers' && ['read', 'create'].includes(action)) return true;
  return Boolean(rolePermissions[role]?.[resource]?.includes(action));
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, encoded) {
  const [algorithm, salt, hash] = String(encoded || '').split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

app.use('/api', async (req, res, next) => {
  if (['/login', '/health', '/setup/status', '/setup/admin'].includes(req.path)) return next();

  try {
    const authorization = req.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return fail(res, 'Authentication required', 401);

    const sessions = collection('sessions');
    const session = await sessions.findOne({
      _id: tokenHash(token),
      expires_at: { $gt: new Date() }
    });
    if (!session) return fail(res, 'Session expired. Please sign in again.', 401);

    const user = await collection('users').findOne({
      _id: session.user_id,
      status: 'Active'
    }, { projection: { password: 0 } });
    if (!user) {
      await sessions.deleteOne({ _id: session._id });
      return fail(res, 'Account is inactive or unavailable', 401);
    }

    const resource = req.path.split('/').filter(Boolean)[0];
    const action = req.method === 'GET' ? 'read' :
      req.method === 'POST' ? 'create' :
        ['PUT', 'PATCH'].includes(req.method) ? 'update' :
          req.method === 'DELETE' ? 'delete' : null;
    if (req.path !== '/logout' && (!action || !hasPermission(user.role, resource, action))) {
      return fail(res, 'You do not have permission to perform this action', 403);
    }

    req.authUser = user;
    req.authSession = session;
    next();
  } catch (error) {
    next(error);
  }
});

app.get('/api/setup/status', asyncRoute(async (req, res) => {
  const users = collection('users');
  const setupLock = await collection('_system').findOne({ _id: 'initial-admin-setup' });
  ok(res, {
    needsAdminSetup: await users.countDocuments() === 0 &&
      (!setupLock || setupLock.expires_at <= new Date())
  });
}));

app.post('/api/setup/admin', asyncRoute(async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || username.trim().length < 3 ||
      username.trim().length > 64 || typeof password !== 'string' ||
      password.length < 12 || password.length > 128) {
    return fail(res, 'Use a username of 3-64 characters and a password of 12-128 characters', 400);
  }

  const users = collection('users');
  if (await users.countDocuments()) return fail(res, 'Administrator setup is already complete', 409);

  const setupLocks = collection('_system');
  const lock = { _id: 'initial-admin-setup', expires_at: new Date(Date.now() + 5 * 60 * 1000) };
  await setupLocks.deleteOne({
    _id: lock._id,
    expires_at: { $lte: new Date() }
  });
  try {
    await setupLocks.insertOne(lock);
  } catch (error) {
    if (error.code === 11000) return fail(res, 'Administrator setup is already in progress', 409);
    throw error;
  }

  try {
    if (await users.countDocuments()) {
      await setupLocks.deleteOne({ _id: lock._id });
      return fail(res, 'Administrator setup is already complete', 409);
    }
    const record = {
      _id: await nextId('users'),
      username: username.trim(),
      password_hash: hashPassword(password),
      role: 'Admin',
      status: 'Active'
    };
    await users.insertOne(record);
    ok(res, { created: true });
  } catch (error) {
    await setupLocks.deleteOne({ _id: lock._id });
    throw error;
  }
}));

function toClient(record) {
  if (!record) return record;
  const { _id, ...data } = record;
  return { id: _id, ...data };
}

function toRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    const error = new Error('Request body must be a JSON object');
    error.status = 400;
    throw error;
  }

  const record = { ...value };
  delete record.id;
  delete record._id;

  for (const [key, item] of Object.entries(record)) {
    if (key.startsWith('$') || key.includes('.')) {
      const error = new Error('Invalid field name');
      error.status = 400;
      throw error;
    }

    if (key.endsWith('_id')) {
      if (item === '' || item === null) {
        record[key] = null;
      } else {
        const id = Number(item);
        if (!Number.isSafeInteger(id) || id < 1) {
          const error = new Error(`${key} must be a positive integer`);
          error.status = 400;
          throw error;
        }
        record[key] = id;
      }
    }
  }

  for (const key of ['price', 'amount', 'total']) {
    if (record[key] !== undefined) {
      const number = Number(record[key]);
      if (!Number.isFinite(number)) {
        const error = new Error(`${key} must be a number`);
        error.status = 400;
        throw error;
      }
      record[key] = number;
    }
  }

  return record;
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function nextId(name) {
  const result = await collection('_counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  const counter = result && result.value !== undefined ? result.value : result;
  return counter.seq;
}

async function attachLinks(records, links) {
  const output = records.map(toClient);

  for (const link of links) {
    const ids = [...new Set(records.map(record => record[link.from]).filter(Number.isSafeInteger))];
    if (!ids.length) {
      output.forEach(record => { record[link.as] = null; });
      continue;
    }

    const linkedRecords = await collection(link.collection)
      .find({ _id: { $in: ids } }, { projection: { [link.field]: 1 } })
      .toArray();
    const linkedById = new Map(linkedRecords.map(record => [record._id, record[link.field]]));
    output.forEach((record, index) => {
      record[link.as] = linkedById.get(records[index][link.from]) ?? null;
    });
  }

  return output;
}

function registerCrud(name, options = {}) {
  const links = options.links || [];
  const strip = options.strip || [];

  app.get(`/api/${name}`, asyncRoute(async (req, res) => {
    let filter = {};
    if (req.authUser.role === 'Customer' && req.authUser.customer_id) {
      if (name === 'customers') filter = { _id: req.authUser.customer_id };
      else if (['subscriptions', 'payments', 'invoices', 'complaints'].includes(name)) {
        filter = { customer_id: req.authUser.customer_id };
      }
    }
    const records = await collection(name).find(filter).sort({ _id: -1 }).toArray();
    ok(res, await attachLinks(records, links));
  }));

  app.get(`/api/${name}/:id`, asyncRoute(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return fail(res, 'ID must be a positive integer', 400);

    let filter = { _id: id };
    if (req.authUser.role === 'Customer' && req.authUser.customer_id) {
      if (name === 'customers') filter = { _id: req.authUser.customer_id };
      else if (['subscriptions', 'payments', 'invoices', 'complaints'].includes(name)) {
        filter = { _id: id, customer_id: req.authUser.customer_id };
      }
    }
    const record = await collection(name).findOne(filter);
    if (!record) return fail(res, 'Not found', 404);
    ok(res, (await attachLinks([record], links))[0]);
  }));

  app.post(`/api/${name}`, asyncRoute(async (req, res) => {
    const record = toRecord(req.body);
    strip.forEach(key => delete record[key]);
    let accountUsername = null;
    let accountPassword = null;
    if (name === 'customers') {
      accountUsername = typeof record.account_username === 'string'
        ? record.account_username.trim()
        : '';
      accountPassword = typeof record.account_password === 'string'
        ? record.account_password
        : '';
      delete record.account_username;
      delete record.account_password;
      if (req.authUser.role === 'Admin') {
        if (accountUsername.length < 3 || accountUsername.length > 64) {
          return fail(res, 'Login username must be 3-64 characters', 400);
        }
        if (accountPassword.length < 12 || accountPassword.length > 128) {
          return fail(res, 'Login password must be 12-128 characters', 400);
        }
        if (await collection('users').findOne({ username: accountUsername })) {
          return fail(res, 'That login username is already in use', 409);
        }
      }
    }
    if (req.authUser.role === 'Customer') {
      if (!req.authUser.customer_id) return fail(res, 'Customer account is not linked to a customer record', 403);
      if (name === 'complaints') {
        record.customer_id = req.authUser.customer_id;
      } else if (name !== 'customers') {
        return fail(res, 'Customers cannot create this type of record', 403);
      }
    }
    if (!Object.keys(record).length) return fail(res, 'At least one field is required', 400);

    record._id = await nextId(name);
    if (name === 'customers') {
      const code = typeof record.code === 'string' ? record.code.trim() : '';
      record.code = code || `CUS-${String(record._id).padStart(4, '0')}`;
    }
    if (name === 'complaints') {
      const code = typeof record.code === 'string' ? record.code.trim() : '';
      record.code = code || `CMP-${String(record._id).padStart(4, '0')}`;
    }
    await collection(name).insertOne(record);
    if (name === 'customers' && req.authUser.role === 'Admin') {
      await collection('users').insertOne({
        _id: await nextId('users'),
        username: accountUsername,
        password_hash: hashPassword(accountPassword),
        role: 'Customer',
        customer_id: record._id,
        status: 'Active'
      });
    }
    ok(res, (await attachLinks([record], links))[0]);
  }));

  app.put(`/api/${name}/:id`, asyncRoute(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return fail(res, 'ID must be a positive integer', 400);
    if (req.authUser.role === 'Customer') {
      if (!req.authUser.customer_id) return fail(res, 'Customer account is not linked to a customer record', 403);
      const ownsRecord = name === 'customers'
        ? id === req.authUser.customer_id
        : ['complaints'].includes(name)
          ? Boolean(await collection(name).findOne({ _id: id, customer_id: req.authUser.customer_id }))
          : false;
      if (!ownsRecord) return fail(res, 'You can only modify your own records', 403);
    }

    const record = toRecord(req.body);
    strip.forEach(key => delete record[key]);
    if (!Object.keys(record).length) return fail(res, 'At least one field is required', 400);

    const result = await collection(name).updateOne({ _id: id }, { $set: record });
    if (!result.matchedCount) return fail(res, 'Not found', 404);
    const updated = await collection(name).findOne({ _id: id });
    ok(res, (await attachLinks([updated], links))[0]);
  }));

  app.delete(`/api/${name}/:id`, asyncRoute(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return fail(res, 'ID must be a positive integer', 400);

    const result = await collection(name).deleteOne({ _id: id });
    if (!result.deletedCount) return fail(res, 'Not found', 404);
    ok(res, { deleted: true });
  }));
}

app.get('/api/dashboard', asyncRoute(async (req, res) => {
  const customerFilter = req.authUser.role === 'Customer' && req.authUser.customer_id
    ? { customer_id: req.authUser.customer_id }
    : null;
  const ownCustomerFilter = req.authUser.role === 'Customer' && req.authUser.customer_id
    ? { _id: req.authUser.customer_id }
    : {};
  const customers = collection('customers');
  const subscriptions = collection('subscriptions');
  const payments = collection('payments');
  const networks = collection('networks');
  const complaints = collection('complaints');
  const invoices = collection('invoices');
  const canReadCustomers = hasPermission(req.authUser.role, 'customers', 'read');
  const canReadPayments = hasPermission(req.authUser.role, 'payments', 'read');
  const canReadInvoices = hasPermission(req.authUser.role, 'invoices', 'read');
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const yearStart = `${currentYear}-01-01`;
  const nextYearStart = `${currentYear + 1}-01-01`;

  const [
    totalCustomers,
    activeSubscriptions,
    paidPayments,
    onlineNetworks,
    totalNetworks,
    openCases,
    activeCustomers,
    paidInvoices,
    totalInvoices,
    recentRecords
  ] = await Promise.all([
    customers.countDocuments(ownCustomerFilter),
    subscriptions.countDocuments({ ...(customerFilter || {}), status: 'Active' }),
    canReadPayments
      ? payments.find({
        ...(customerFilter || {}),
        status: 'Paid',
        payment_date: { $gte: yearStart, $lt: nextYearStart }
      }, { projection: { amount: 1, payment_date: 1 } }).toArray()
      : Promise.resolve([]),
    networks.countDocuments({ status: 'Online' }),
    networks.countDocuments(),
    complaints.countDocuments({
      ...(customerFilter || {}),
      status: { $nin: ['Resolved', 'Closed'] }
    }),
    customers.countDocuments({ ...ownCustomerFilter, status: 'Active' }),
    canReadInvoices ? invoices.countDocuments({ ...(customerFilter || {}), status: 'Paid' }) : Promise.resolve(null),
    canReadInvoices ? invoices.countDocuments(customerFilter || {}) : Promise.resolve(null),
    canReadCustomers
      ? customers.find(ownCustomerFilter).sort({ _id: -1 }).limit(5).toArray()
      : Promise.resolve([])
  ]);

  const recentCustomers = await Promise.all(recentRecords.map(async customer => {
    const subscription = await subscriptions.findOne(
      { customer_id: customer._id },
      { sort: { _id: -1 }, projection: { package_id: 1 } }
    );
    const packageRecord = subscription
      ? await collection('packages').findOne({ _id: subscription.package_id }, { projection: { name: 1 } })
      : null;
    return {
      name: customer.name,
      code: customer.code,
      status: customer.status,
      register_date: customer.register_date,
      package_name: packageRecord ? packageRecord.name : null
    };
  }));
  const monthlyRevenue = Array(12).fill(0);
  paidPayments.forEach(payment => {
    const month = Number(String(payment.payment_date || '').slice(5, 7)) - 1;
    if (month >= 0 && month < 12) {
      monthlyRevenue[month] += Number(payment.amount || 0);
    }
  });

  const dashboardData = {
    totalCustomers,
    activeSubscriptions,
    onlineNetworks,
    totalNetworks,
    openCases,
    activeCustomers
  };
  if (canReadCustomers) dashboardData.recentCustomers = recentCustomers;
  if (canReadPayments) {
    dashboardData.year = currentYear;
    dashboardData.monthlyRevenue = monthlyRevenue;
    dashboardData.paidThisMonth = monthlyRevenue[currentMonth];
  }
  if (canReadInvoices) {
    dashboardData.paidInvoices = paidInvoices;
    dashboardData.totalInvoices = totalInvoices;
  }
  ok(res, dashboardData);
}));

registerCrud('customers');
registerCrud('packages');
registerCrud('installations', {
  links: [{ from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }]
});
registerCrud('networks');
registerCrud('routers', {
  links: [{ from: 'network_id', collection: 'networks', field: 'name', as: 'network' }]
});
registerCrud('monitoring', {
  links: [{ from: 'network_id', collection: 'networks', field: 'name', as: 'network' }]
});
registerCrud('complaints', {
  links: [{ from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }]
});
registerCrud('promotions');
registerCrud('staff');
registerCrud('subscriptions', {
  links: [
    { from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' },
    { from: 'package_id', collection: 'packages', field: 'name', as: 'package' }
  ],
  strip: ['customer', 'package']
});
registerCrud('payments', {
  links: [
    { from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' },
    { from: 'subscription_id', collection: 'subscriptions', field: 'code', as: 'subscription' }
  ],
  strip: ['customer', 'subscription']
});
registerCrud('invoices', {
  links: [{ from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }],
  strip: ['customer']
});

app.get('/api/users', asyncRoute(async (req, res) => {
  const records = await collection('users').find().sort({ _id: 1 }).toArray();
  const users = await attachLinks(records, [
    { from: 'staff_id', collection: 'staff', field: 'name', as: 'staff' },
    { from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }
  ]);
  ok(res, users.map(({ password, password_hash, ...user }) => user));
}));

app.post('/api/users', asyncRoute(async (req, res) => {
  const record = toRecord(req.body);
  const password = record.password;
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return fail(res, 'Password must be 12-128 characters', 400);
  }
  delete record.password;
  record.password_hash = hashPassword(password);
  record.role = record.role || 'Customer';
  if (!['Admin', 'Customer'].includes(record.role)) {
    return fail(res, 'Only Administrator and Customer roles are allowed', 400);
  }
  if (record.role === 'Customer' && !Number.isSafeInteger(record.customer_id)) {
    return fail(res, 'A customer account must be linked to a customer', 400);
  }
  if (record.role === 'Admin') delete record.customer_id;
  record.status = record.status || 'Active';
  record._id = await nextId('users');
  await collection('users').insertOne(record);

  const user = (await attachLinks([record], [
    { from: 'staff_id', collection: 'staff', field: 'name', as: 'staff' },
    { from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }
  ]))[0];
  delete user.password;
  delete user.password_hash;
  ok(res, user);
}));

app.put('/api/users/:id', asyncRoute(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 'ID must be a positive integer', 400);

  const record = toRecord(req.body);
  const password = record.password;
  delete record.password;
  delete record.password_hash;
  if (typeof password === 'string' && password) record.password_hash = hashPassword(password);
  delete record.staff;
  delete record.last_login;
  if (record.role && !['Admin', 'Customer'].includes(record.role)) {
    return fail(res, 'Only Administrator and Customer roles are allowed', 400);
  }
  if (record.role === 'Customer' && !Number.isSafeInteger(record.customer_id)) {
    return fail(res, 'A customer account must be linked to a customer', 400);
  }
  if (record.role === 'Admin') delete record.customer_id;
  if (!Object.keys(record).length) return fail(res, 'At least one field is required', 400);

  const result = await collection('users').updateOne({ _id: id }, { $set: record });
  if (!result.matchedCount) return fail(res, 'Not found', 404);
  const updated = await collection('users').findOne({ _id: id });
  const user = (await attachLinks([updated], [
    { from: 'staff_id', collection: 'staff', field: 'name', as: 'staff' },
    { from: 'customer_id', collection: 'customers', field: 'name', as: 'customer' }
  ]))[0];
  delete user.password;
  delete user.password_hash;
  ok(res, user);
}));

app.delete('/api/users/:id', asyncRoute(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return fail(res, 'ID must be a positive integer', 400);

  const result = await collection('users').deleteOne({ _id: id });
  if (!result.deletedCount) return fail(res, 'Not found', 404);
  ok(res, { deleted: true });
}));

app.post('/api/login', asyncRoute(async (req, res) => {
  const { username, password, loginType } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return fail(res, 'Username and password are required', 400);
  }
  const user = await collection('users').findOne({ username, status: 'Active' });
  if (!user) return fail(res, 'Invalid username or password', 401);
  const validPassword = user.password_hash
    ? verifyPassword(password, user.password_hash)
    : user.password === password;
  if (!validPassword) return fail(res, 'Invalid username or password', 401);
  if (loginType === 'admin' && user.role !== 'Admin') {
    return fail(res, 'This account is not an administrator', 403);
  }
  if (loginType === 'customer' && user.role !== 'Customer') {
    return fail(res, 'This account is not a customer account', 403);
  }
  if (!loginType || !['admin', 'customer'].includes(loginType)) {
    return fail(res, 'Select Administrator or Customer login', 400);
  }

  const lastLogin = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const loginUpdate = { $set: { last_login: lastLogin } };
  if (!user.password_hash) {
    loginUpdate.$set.password_hash = hashPassword(password);
    loginUpdate.$unset = { password: '' };
  }
  await collection('users').updateOne({ _id: user._id }, loginUpdate);
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await collection('sessions').insertOne({
    _id: tokenHash(token),
    user_id: user._id,
    expires_at: expiresAt
  });
  const staff = user.staff_id
    ? await collection('staff').findOne({ _id: user.staff_id }, { projection: { name: 1 } })
    : null;
  const customer = user.customer_id
    ? await collection('customers').findOne({ _id: user.customer_id }, { projection: { name: 1 } })
    : null;
  delete user.password;
  delete user.password_hash;
  ok(res, { ...toClient(user), staff_name: staff ? staff.name : null, customer_name: customer ? customer.name : null, token });
}));

app.post('/api/logout', asyncRoute(async (req, res) => {
  await collection('sessions').deleteOne({ _id: req.authSession._id });
  ok(res, { logged_out: true });
}));

async function groupedByStatus(name, sumField) {
  const projection = sumField ? { status: 1, [sumField]: 1 } : { status: 1 };
  const records = await collection(name).find({}, { projection }).toArray();
  const groups = new Map();

  for (const record of records) {
    const group = groups.get(record.status) || { status: record.status, cnt: 0 };
    group.cnt += 1;
    if (sumField) group.total = (group.total || 0) + Number(record[sumField] || 0);
    groups.set(record.status, group);
  }

  return [...groups.values()];
}

app.get('/api/reports', asyncRoute(async (req, res) => {
  const [customers, subscriptions, payments, networks, complaints] = await Promise.all([
    groupedByStatus('customers'),
    groupedByStatus('subscriptions'),
    groupedByStatus('payments', 'amount'),
    groupedByStatus('networks'),
    groupedByStatus('complaints')
  ]);
  ok(res, { customers, subscriptions, payments, networks, complaints });
}));

app.get('/api/health', asyncRoute(async (req, res) => {
  await getDatabase().command({ ping: 1 });
  ok(res, { status: 'ok', database: 'connected', time: new Date().toISOString() });
}));

app.use((error, req, res, next) => {
  if (error.code === 11000) return fail(res, 'A record with this unique value already exists', 409);
  if (error.status) return fail(res, error.message, error.status);
  console.error(error);
  fail(res, 'The request could not be completed');
});

async function start() {
  try {
    await initializeAppDatabase();
    app.listen(PORT, () => {
      console.log(`MGM ISP API running on http://localhost:${PORT}`);
      console.log(`MongoDB connected to database "${process.env.MONGODB_DB || 'mgm_isp'}"`);
    });
  } catch (error) {
    console.error('Could not start the API. Check the MongoDB service and MONGODB_URI.', error.message);
    process.exitCode = 1;
    await closeDatabase();
  }
}

if (require.main === module) start();

module.exports = Object.assign(app, { app, start });
