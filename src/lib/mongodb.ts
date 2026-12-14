import { MongoClient } from 'mongodb'

const uri = process.env.MONGODB_URI
const globalForMongo = globalThis as typeof globalThis & { mongoClient?: MongoClient }

export const mongoClient = uri
  ? (globalForMongo.mongoClient ??= new MongoClient(uri))
  : null

export function getMongoDb() {
  if (!mongoClient) throw new Error('MongoDB Atlas is not configured.')
  return mongoClient.db(process.env.MONGODB_DB_NAME || undefined)
}
