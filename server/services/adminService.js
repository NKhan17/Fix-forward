import mongoose from 'mongoose'
import Provider from '../models/Provider.js'
import Quotation from '../models/Quotation.js'
import RepairRequest from '../models/RepairRequest.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'

export async function getPlatformOverview() {
  const [
    totalUsers,
    totalProviders,
    pendingProviders,
    totalRepairs,
    activeRepairs,
    completedRepairs,
    openQuotations,
    repairStatuses,
  ] = await Promise.all([
    User.countDocuments(),
    Provider.countDocuments(),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    RepairRequest.countDocuments(),
    RepairRequest.countDocuments({
      status: { $in: ['REPORTED', 'QUOTED', 'ACCEPTED', 'REPAIRING', 'READY'] },
    }),
    RepairRequest.countDocuments({ status: 'COLLECTED' }),
    Quotation.countDocuments({ status: 'OPEN' }),
    RepairRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ])

  return {
    totalUsers,
    totalProviders,
    pendingProviders,
    totalRepairs,
    activeRepairs,
    completedRepairs,
    openQuotations,
    repairsByStatus: Object.fromEntries(
      repairStatuses.map(({ _id, count }) => [_id, count]),
    ),
  }
}

export async function listPendingProviders() {
  return Provider.find({ verificationStatus: 'pending' })
    .populate('owner', 'name email createdAt')
    .sort({ createdAt: 1 })
}

export async function decideProviderVerification(providerId, adminId, decision, reason = '') {
  const verificationStatus = decision === 'approve' ? 'verified' : 'rejected'
  const provider = await Provider.findOneAndUpdate(
    { _id: providerId, verificationStatus: 'pending' },
    {
      $set: {
        verificationStatus,
        verificationReviewedBy: new mongoose.Types.ObjectId(adminId),
        verificationReviewedAt: new Date(),
        verificationReason: decision === 'reject' ? reason : '',
      },
    },
    { returnDocument: 'after', runValidators: true },
  ).populate('owner', 'name email')

  if (provider) {
    return provider
  }

  const exists = await Provider.exists({ _id: providerId })
  if (!exists) {
    throw new AppError('Provider application not found', 404, 'PROVIDER_NOT_FOUND')
  }

  throw new AppError('This provider application has already been reviewed', 409, 'PROVIDER_ALREADY_REVIEWED')
}
