import { MongoClient, Db, Collection } from 'mongodb';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.MONGODB_DB || 'rkw';

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getClientPromise(): Promise<MongoClient> {
  if (!uri) {
    return Promise.reject(new Error('MONGODB_URI environment variable is not configured.'));
  }

  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 10000,
      });
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  }

  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10000,
    });
    global._mongoClientPromise = client.connect();
  }
  return global._mongoClientPromise;
}

export async function getDatabase(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(dbName);
}

export async function getOrdersCollection(): Promise<Collection> {
  const db = await getDatabase();
  return db.collection('orders');
}

export async function getProductsCollection(): Promise<Collection> {
  const db = await getDatabase();
  return db.collection('products');
}

export async function getSettingsCollection(): Promise<Collection> {
  const db = await getDatabase();
  return db.collection('settings');
}

export async function getCouponsCollection(): Promise<Collection> {
  const db = await getDatabase();
  return db.collection('coupons');
}
