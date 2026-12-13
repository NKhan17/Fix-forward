import Provider from '../models/Provider.js'
import Quotation from '../models/Quotation.js'
import RepairRequest from '../models/RepairRequest.js'
import RepairUpdate from '../models/RepairUpdate.js'
import AppError from '../utils/AppError.js'
import { attachProviderRatings, listCustomerReviews } from './reviewService.js'
import withTransaction from './transaction.js'

const progressTransitions = {
  REPAIRING: 'ACCEPTED',
  READY: 'REPAIRING',
}

function repairNotFound() {
  return new AppError('Repair request not found', 404, 'REPAIR_NOT_FOUND')
}

export async function updateRepairProgress(userId, repairRequestId, status, note = '') {
  return withTransaction(async (session) => {
    const provider = await Provider.findOne({
      owner: userId,
      verificationStatus: 'verified',
    }).session(session)
    if (!provider) {
      throw new AppError('A verified provider profile is required to update repairs', 403, 'PROVIDER_NOT_VERIFIED')
    }

    const repair = await RepairRequest.findById(repairRequestId).session(session)
    if (!repair) {
      throw repairNotFound()
    }
    if (!repair.selectedProvider || !repair.selectedProvider.equals(provider._id)) {
      throw new AppError('Only the selected provider can update this repair', 403, 'NOT_SELECTED_PROVIDER')
    }

    const fromStatus = progressTransitions[status]
    if (!fromStatus || repair.status !== fromStatus) {
      throw new AppError(
        `Cannot transition a repair from ${repair.status} to ${status}`,
        409,
        'INVALID_STATUS_TRANSITION',
      )
    }

    const updatedRepair = await RepairRequest.findOneAndUpdate(
      { _id: repair._id, selectedProvider: provider._id, status: fromStatus },
      { $set: { status } },
      { returnDocument: 'after', session, runValidators: true },
    )

    if (!updatedRepair) {
      throw new AppError('The repair status changed; reload and try again', 409, 'INVALID_STATUS_TRANSITION')
    }

    const [update] = await RepairUpdate.create(
      [
        {
          repairRequest: repair._id,
          fromStatus,
          toStatus: status,
          note,
          actor: userId,
        },
      ],
      { session },
    )

    return { repair: updatedRepair, update }
  })
}

export async function confirmRepairCollection(customerId, repairRequestId, note = '') {
  return withTransaction(async (session) => {
    const repair = await RepairRequest.findOne({
      _id: repairRequestId,
      customer: customerId,
    }).session(session)

    if (!repair) {
      throw repairNotFound()
    }
    if (repair.status !== 'READY') {
      throw new AppError(
        'Collection can only be confirmed after the provider marks the repair ready',
        409,
        'REPAIR_NOT_READY',
      )
    }

    const collectedRepair = await RepairRequest.findOneAndUpdate(
      { _id: repair._id, customer: customerId, status: 'READY' },
      { $set: { status: 'COLLECTED' } },
      { returnDocument: 'after', session, runValidators: true },
    )

    if (!collectedRepair) {
      throw new AppError('The repair status changed; reload and try again', 409, 'INVALID_STATUS_TRANSITION')
    }

    const [update] = await RepairUpdate.create(
      [
        {
          repairRequest: repair._id,
          fromStatus: 'READY',
          toStatus: 'COLLECTED',
          note,
          actor: customerId,
        },
      ],
      { session },
    )

    return { repair: collectedRepair, update }
  })
}

export async function getRepairHistory(userId, role) {
  let filter
  let populate

  if (role === 'customer') {
    filter = { customer: userId }
    populate = [
      'selectedProvider',
      'businessName description serviceCategories serviceAreas verificationStatus profileImage',
    ]
  } else {
    const provider = await Provider.findOne({ owner: userId })
    if (!provider) {
      throw new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
    }
    filter = { selectedProvider: provider._id, status: 'COLLECTED' }
    populate = ['customer', 'name']
  }

  const repairs = await RepairRequest.find(filter)
    .populate(populate[0], populate[1])
    .sort({ updatedAt: -1 })
  const repairIds = repairs.map((repair) => repair._id)
  const updates = await RepairUpdate.find({ repairRequest: { $in: repairIds } })
    .populate('actor', 'name role')
    .sort({ createdAt: 1 })

  const updatesByRepair = new Map()
  for (const update of updates) {
    const key = update.repairRequest.toString()
    const history = updatesByRepair.get(key) ?? []
    history.push(update)
    updatesByRepair.set(key, history)
  }

  const normalizedRepairs = repairs.map((repair) => ({
    ...repair.toObject(),
    updates: updatesByRepair.get(repair._id.toString()) ?? [],
  }))
  if (role !== 'customer') return normalizedRepairs

  const [ratedRepairs, reviews] = await Promise.all([
    attachProviderRatings(normalizedRepairs, 'selectedProvider'),
    listCustomerReviews(userId, repairIds),
  ])
  return ratedRepairs.map((repair) => ({
    ...repair,
    review: reviews.get(repair._id.toString()) ?? null,
  }))
}

export async function listAssignedRepairs(userId) {
  const provider = await Provider.findOne({ owner: userId })
  if (!provider) {
    throw new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
  }

  const repairs = await RepairRequest.find({
    selectedProvider: provider._id,
    status: { $in: ['ACCEPTED', 'REPAIRING', 'READY'] },
  })
    .select('-customer -location.postalCode')
    .populate(
      'acceptedQuotation',
      'estimatedCost estimatedCompletionDays diagnosis proposedSolution warrantyDays status',
    )
    .sort({ updatedAt: -1 })
  const repairIds = repairs.map((repair) => repair._id)
  const updates = await RepairUpdate.find({ repairRequest: { $in: repairIds } })
    .populate('actor', 'name role')
    .sort({ createdAt: 1 })

  const updatesByRepair = new Map()
  for (const update of updates) {
    const key = update.repairRequest.toString()
    const history = updatesByRepair.get(key) ?? []
    history.push(update)
    updatesByRepair.set(key, history)
  }

  return repairs.map((repair) => ({
    ...repair.toObject(),
    updates: updatesByRepair.get(repair._id.toString()) ?? [],
  }))
}

export async function listProviderQuotations(userId) {
  const provider = await Provider.findOne({ owner: userId })
  if (!provider) {
    throw new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
  }

  return Quotation.find({ provider: provider._id })
    .populate(
      'repairRequest',
      'deviceCategory title brand model issueCategory location.city location.region status',
    )
    .sort({ createdAt: -1 })
}
