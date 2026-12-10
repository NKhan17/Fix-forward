import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'

const collectionName = 'fixforward_phase6_checks'
const recordKind = 'atlas-connectivity-check'
const recordId = `phase6-${randomUUID()}`
const uri = process.env.MONGODB_URI

if (!uri) {
  console.error('Atlas check requires MONGODB_URI in the process environment.')
  process.exitCode = 1
} else {
  const connection = mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10000 })
  let inserted = false
  let failed = false

  try {
    await connection.asPromise()
    const collection = connection.db.collection(collectionName)
    await collection.insertOne({ _id: recordId, kind: recordKind, createdAt: new Date() })
    inserted = true

    const record = await collection.findOne({ _id: recordId, kind: recordKind })
    if (!record) {
      throw new Error('Inserted record could not be read back')
    }

    console.log('Atlas connection and disposable record read succeeded.')
  } catch (error) {
    failed = true
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Atlas check failed (${error?.name || 'Error'}): ${message}. Check Atlas network access and database permissions.`)
  } finally {
    if (inserted && connection.db) {
      try {
        const collection = connection.db.collection(collectionName)
        const deletion = await collection.deleteOne({ _id: recordId, kind: recordKind })
        const remainingRecord = await collection.findOne({ _id: recordId })

        if (deletion.deletedCount !== 1 || remainingRecord) {
          failed = true
          console.error(`Atlas cleanup did not confirm removal of test record ${recordId}.`)
        } else {
          console.log('Only the disposable Atlas check record was deleted.')
        }
      } catch (error) {
        failed = true
        console.error(`Atlas cleanup failed for test record ${recordId} (${error?.name || 'Error'}).`)
      }
    }

    await connection.close().catch(() => {
      failed = true
      console.error('Atlas verification connection could not be closed cleanly.')
    })

    if (failed) {
      process.exitCode = 1
    }
  }
}
