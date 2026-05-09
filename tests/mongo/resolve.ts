import type { Db } from 'mongodb'
import { MongoClient } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'

// -------------------------------------------------------------
// Db Resolver: Resolves a unique database each pass
// -------------------------------------------------------------

export function db(callback: (db: Db) => Promise<void> | void) {
  return async () => {
    const mongod = await MongoMemoryServer.create()
    const uri = mongod.getUri()

    const client = new MongoClient(uri)
    const db = (await client.connect()).db()
    try {
      await callback(db)
    } finally {
      await client.close()
      await mongod.stop()
    }
  }
}

// -------------------------------------------------------------
// Common Database Structure
// -------------------------------------------------------------

import { MongoDatabase, Type } from '@sidewinder/mongo'

const Vector = Type.Object(
  {
    _id: Type.ObjectId(),
    x: Type.Number(),
    y: Type.Number(),
    z: Type.Number(),
  },
  { additionalProperties: false },
)

const VectorNoID = Type.Object(
  {
    x: Type.Number(),
    y: Type.Number(),
    z: Type.Number(),
  },
  { additionalProperties: false },
)

const Schema = Type.Database({
  vectors: Vector,
  'vectors-no-id': VectorNoID,
})

export function database(callback: (db: MongoDatabase<typeof Schema>) => Promise<void> | void) {
  return async () =>
    db(async (db) => {
      const database = new MongoDatabase(Schema, db)
      await callback(database)
    })()
}
