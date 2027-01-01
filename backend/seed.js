const uniqueFields = {
  staff: 'code',
  users: 'username',
  customers: 'code',
  packages: 'code',
  subscriptions: 'code',
  installations: 'code',
  networks: 'code',
  routers: 'code',
  complaints: 'code',
  payments: 'code',
  invoices: 'number',
  promotions: 'code'
};

async function initializeDatabase(database) {
  const counters = database.collection('_counters');

  for (const [name, uniqueField] of Object.entries(uniqueFields)) {
    const collection = database.collection(name);
    const latest = await collection.find({}, { projection: { _id: 1 } })
      .sort({ _id: -1 }).limit(1).next();
    await counters.updateOne(
      { _id: name },
      { $max: { seq: latest ? latest._id : 0 } },
      { upsert: true }
    );
    await collection.createIndex({ [uniqueField]: 1 }, { unique: true });
  }
}

module.exports = { initializeDatabase };
