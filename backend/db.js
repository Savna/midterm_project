const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const databaseName = process.env.MONGODB_DB || 'mgm_isp';

let client;
let database;

async function connectDatabase() {
  if (database) return database;

  if (process.env.VERCEL && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in Vercel project settings');
  }

  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  database = client.db(databaseName);
  await database.command({ ping: 1 });
  return database;
}

function getDatabase() {
  if (!database) throw new Error('MongoDB has not been connected');
  return database;
}

async function closeDatabase() {
  if (client) await client.close();
  client = undefined;
  database = undefined;
}

module.exports = { connectDatabase, getDatabase, closeDatabase };
