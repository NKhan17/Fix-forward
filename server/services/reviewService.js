import mongoose from 'mongoose'
import Provider from '../models/Provider.js'
import RepairRequest from '../models/RepairRequest.js'
import Review from '../models/Review.js'
import AppError from '../utils/AppError.js'

export async function createRepairReview(customerId, repairRequestId, data) {
  const repair = await RepairRequest.findOne({
    _id: repairRequestId,
    customer: customerId,
  })

  if (!repair) {
    throw new AppError('Repair request not found', 404, 'REPAIR_NOT_FOUND')
  }
  if (repair.status !== 'COLLECTED' || !repair.selectedProvider) {
    throw new AppError('A review is available only after a selected provider completes the repair', 409, 'REPAIR_NOT_COLLECTED')
  }

  const provider = await Provider.findById(repair.selectedProvider).select('owner')
  if (!provider || provider.owner.equals(customerId)) {
    throw new AppError('You cannot review this provider', 403, 'REVIEW_NOT_ALLOWED')
  }

  try {
    return await Review.create({
      ...data,
      repairRequest: repair._id,
      customer: customerId,
      provider: provider._id,
    })
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError('This completed repair has already been reviewed', 409, 'REVIEW_ALREADY_EXISTS')
    }
    throw error
  }
}

export async function getProviderRatingSummaries(providerIds) {
  const ids = [...new Set(providerIds.filter(Boolean).map((id) => id.toString()))]
  if (!ids.length) return new Map()

  const summaries = await Review.aggregate([
    { $match: { provider: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) } } },
    { $group: { _id: '$provider', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ])
  return new Map(summaries.map(({ _id, average, count }) => [
    _id.toString(),
    { average: Math.round(average * 10) / 10, count },
  ]))
}

export async function attachProviderRatings(records, providerField) {
  const summaries = await getProviderRatingSummaries(
    records.map((record) => record[providerField]?._id ?? record[providerField]),
  )

  return records.map((record) => {
    const result = record.toObject ? record.toObject() : { ...record }
    const provider = result[providerField]
    if (!provider) return result
    const providerId = provider._id?.toString() ?? provider.toString()
    result[providerField] = {
      ...(provider.toObject ? provider.toObject() : provider),
      rating: summaries.get(providerId) ?? { average: null, count: 0 },
    }
    return result
  })
}

export async function listCustomerReviews(customerId, repairIds) {
  if (!repairIds.length) return new Map()
  const reviews = await Review.find({
    customer: customerId,
    repairRequest: { $in: repairIds },
  }).lean()
  return new Map(reviews.map((review) => [review.repairRequest.toString(), review]))
}
