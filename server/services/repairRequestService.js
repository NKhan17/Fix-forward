import Provider from '../models/Provider.js'
import Quotation from '../models/Quotation.js'
import RepairRequest from '../models/RepairRequest.js'
import RepairUpdate from '../models/RepairUpdate.js'
import AppError from '../utils/AppError.js'
import { attachProviderRatings, listCustomerReviews } from './reviewService.js'
import withTransaction from './transaction.js'

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function notFound() {
  return new AppError('Repair request not found', 404, 'REPAIR_NOT_FOUND')
}

export async function createRepairRequest(customerId, data) {
  return withTransaction(async (session) => {
    const [repair] = await RepairRequest.create(
      [{ ...data, customer: customerId }],
      { session },
    )

    await RepairUpdate.create(
      [
        {
          repairRequest: repair._id,
          fromStatus: null,
          toStatus: 'REPORTED',
          actor: customerId,
          note: 'Repair request created',
        },
      ],
      { session },
    )

    return repair
  })
}

export async function listCustomerRequests(customerId) {
  const repairs = await RepairRequest.find({ customer: customerId })
    .populate('selectedProvider', 'businessName description serviceCategories')
    .sort({ createdAt: -1 })
  return attachProviderRatings(repairs, 'selectedProvider')
}

export async function listRelevantOpenRequests(userId) {
  const provider = await Provider.findOne({ owner: userId })
  if (!provider) {
    throw new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
  }
  if (provider.verificationStatus !== 'verified') {
    throw new AppError('Provider verification is required to view open requests', 403, 'PROVIDER_NOT_VERIFIED')
  }

  const areaPatterns = provider.serviceAreas
    .flatMap((area) => area.split(','))
    .map((area) => area.trim())
    .filter(Boolean)
    .map((area) => new RegExp(`^${escapeRegex(area)}$`, 'i'))

  return RepairRequest.find({
    status: { $in: ['REPORTED', 'QUOTED'] },
    deviceCategory: { $in: provider.serviceCategories },
    $or: [
      { 'location.city': { $in: areaPatterns } },
      { 'location.region': { $in: areaPatterns } },
      { 'location.country': { $in: areaPatterns } },
    ],
  })
    .select(
      'deviceCategory title brand model issueCategory description images location.city location.region location.country status createdAt updatedAt',
    )
    .sort({ createdAt: -1 })
    .limit(100)
}

export async function getCustomerRepairRequest(customerId, repairRequestId) {
  const repair = await RepairRequest.findOne({
    _id: repairRequestId,
    customer: customerId,
  }).populate('selectedProvider', 'businessName description serviceCategories')

  if (!repair) {
    throw notFound()
  }

  const updates = await RepairUpdate.find({ repairRequest: repair._id })
    .populate('actor', 'name role')
    .sort({ createdAt: 1 })

  const [ratedRepairs, reviews] = await Promise.all([
    attachProviderRatings([repair], 'selectedProvider'),
    listCustomerReviews(customerId, [repair._id]),
  ])
  return {
    repair: ratedRepairs[0],
    updates,
    review: reviews.get(repair._id.toString()) ?? null,
  }
}

export async function updateRepairRequest(customerId, repairRequestId, changes) {
  const repair = await RepairRequest.findOne({
    _id: repairRequestId,
    customer: customerId,
  })
  if (!repair) {
    throw notFound()
  }
  if (repair.status !== 'REPORTED') {
    throw new AppError(
      'Repair details can only be edited before a provider submits a quotation',
      409,
      'REPAIR_NOT_EDITABLE',
    )
  }

  const updatedRepair = await RepairRequest.findOneAndUpdate(
    { _id: repair._id, customer: customerId, status: 'REPORTED' },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  )

  if (!updatedRepair) {
    throw new AppError('The repair request changed; reload and try again', 409, 'REPAIR_CHANGED')
  }

  return updatedRepair
}

export async function cancelRepairRequest(customerId, repairRequestId, reason = '') {
  return withTransaction(async (session) => {
    const repair = await RepairRequest.findOne({
      _id: repairRequestId,
      customer: customerId,
    }).session(session)

    if (!repair) {
      throw notFound()
    }
    if (!['REPORTED', 'QUOTED'].includes(repair.status)) {
      throw new AppError(
        'A repair can only be cancelled before a quotation is accepted',
        409,
        'REPAIR_NOT_CANCELLABLE',
      )
    }

    const fromStatus = repair.status
    const cancelled = await RepairRequest.findOneAndUpdate(
      {
        _id: repair._id,
        customer: customerId,
        status: fromStatus,
        acceptedQuotation: null,
      },
      { $set: { status: 'CANCELLED' } },
      { returnDocument: 'after', session, runValidators: true },
    )

    if (!cancelled) {
      throw new AppError('The repair request changed; reload and try again', 409, 'REPAIR_CHANGED')
    }

    await Quotation.updateMany(
      { repairRequest: repair._id, status: 'OPEN' },
      { $set: { status: 'CLOSED' } },
      { session },
    )
    await RepairUpdate.create(
      [
        {
          repairRequest: repair._id,
          fromStatus,
          toStatus: 'CANCELLED',
          actor: customerId,
          note: reason,
        },
      ],
      { session },
    )

    return cancelled
  })
}
