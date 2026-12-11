import Provider from '../models/Provider.js'
import Quotation from '../models/Quotation.js'
import RepairRequest from '../models/RepairRequest.js'
import RepairUpdate from '../models/RepairUpdate.js'
import AppError from '../utils/AppError.js'
import { attachProviderRatings } from './reviewService.js'
import withTransaction from './transaction.js'

function repairNotFound() {
  return new AppError('Repair request not found', 404, 'REPAIR_NOT_FOUND')
}

function quotationNotFound() {
  return new AppError('Quotation not found', 404, 'QUOTATION_NOT_FOUND')
}

function providerServesLocation(provider, location) {
  const serviceAreas = new Set(
    provider.serviceAreas
      .flatMap((area) => area.split(','))
      .map((area) => area.trim().toLocaleLowerCase()),
  )

  return [location.city, location.region, location.country].some((area) =>
    serviceAreas.has(area.toLocaleLowerCase()),
  )
}

export async function listCustomerQuotations(customerId, repairRequestId) {
  const repair = await RepairRequest.exists({
    _id: repairRequestId,
    customer: customerId,
  })

  if (!repair) {
    throw repairNotFound()
  }

  const quotations = await Quotation.find({ repairRequest: repairRequestId })
    .populate('provider', 'businessName description serviceCategories')
    .sort({ estimatedCost: 1, createdAt: 1 })
  return attachProviderRatings(quotations, 'provider')
}

export async function createQuotation(userId, repairRequestId, data) {
  return withTransaction(async (session) => {
    const provider = await Provider.findOne({
      owner: userId,
      verificationStatus: 'verified',
    }).session(session)

    if (!provider) {
      throw new AppError('A verified provider profile is required to submit quotations', 403, 'PROVIDER_NOT_VERIFIED')
    }

    const repair = await RepairRequest.findById(repairRequestId).session(session)
    if (!repair) {
      throw repairNotFound()
    }
    if (!['REPORTED', 'QUOTED'].includes(repair.status)) {
      throw new AppError('This repair request is no longer accepting quotations', 409, 'QUOTATIONS_CLOSED')
    }
    if (!provider.serviceCategories.includes(repair.deviceCategory)) {
      throw new AppError('This repair request is outside your service categories', 403, 'REQUEST_NOT_IN_SERVICE_AREA')
    }
    if (!providerServesLocation(provider, repair.location)) {
      throw new AppError('This repair request is outside your service area', 403, 'REQUEST_NOT_IN_SERVICE_AREA')
    }

    const existing = await Quotation.exists({
      repairRequest: repair._id,
      provider: provider._id,
      status: 'OPEN',
    }).session(session)

    if (existing) {
      throw new AppError(
        'An active quotation already exists for this repair request',
        409,
        'ACTIVE_QUOTATION_EXISTS',
      )
    }

    const [quotation] = await Quotation.create(
      [
        {
          ...data,
          repairRequest: repair._id,
          provider: provider._id,
        },
      ],
      { session },
    )

    if (repair.status === 'REPORTED') {
      const updatedRepair = await RepairRequest.findOneAndUpdate(
        { _id: repair._id, status: 'REPORTED', acceptedQuotation: null },
        { $set: { status: 'QUOTED' } },
        { returnDocument: 'after', session, runValidators: true },
      )

      if (!updatedRepair) {
        throw new AppError('This repair request is no longer accepting quotations', 409, 'QUOTATIONS_CLOSED')
      }

      await RepairUpdate.create(
        [
          {
            repairRequest: repair._id,
            fromStatus: 'REPORTED',
            toStatus: 'QUOTED',
            actor: userId,
            note: 'First quotation submitted',
          },
        ],
        { session },
      )
    }

    return quotation
  })
}

export async function acceptQuotation(customerId, repairRequestId, quotationId) {
  return withTransaction(async (session) => {
    const repair = await RepairRequest.findOne({
      _id: repairRequestId,
      customer: customerId,
    }).session(session)

    if (!repair) {
      throw repairNotFound()
    }
    if (!['REPORTED', 'QUOTED'].includes(repair.status) || repair.acceptedQuotation) {
      throw new AppError('A quotation has already been accepted or quotations are closed', 409, 'QUOTATIONS_CLOSED')
    }

    const quotation = await Quotation.findOne({
      _id: quotationId,
      repairRequest: repair._id,
      status: 'OPEN',
    }).session(session)

    if (!quotation) {
      throw quotationNotFound()
    }

    const provider = await Provider.findOne({
      _id: quotation.provider,
      verificationStatus: 'verified',
    }).session(session)

    if (!provider) {
      throw new AppError('The quoted provider is no longer verified', 403, 'PROVIDER_NOT_VERIFIED')
    }

    const acceptedRepair = await RepairRequest.findOneAndUpdate(
      {
        _id: repair._id,
        customer: customerId,
        status: repair.status,
        acceptedQuotation: null,
      },
      {
        $set: {
          status: 'ACCEPTED',
          acceptedQuotation: quotation._id,
          selectedProvider: quotation.provider,
        },
      },
      { returnDocument: 'after', session, runValidators: true },
    )

    if (!acceptedRepair) {
      throw new AppError('Another quotation was accepted first', 409, 'QUOTATION_ALREADY_ACCEPTED')
    }

    const winnerUpdate = await Quotation.updateOne(
      { _id: quotation._id, repairRequest: repair._id, status: 'OPEN' },
      { $set: { status: 'ACCEPTED' } },
      { session },
    )

    if (winnerUpdate.modifiedCount !== 1) {
      throw new AppError('Another quotation was accepted first', 409, 'QUOTATION_ALREADY_ACCEPTED')
    }

    await Quotation.updateMany(
      {
        repairRequest: repair._id,
        _id: { $ne: quotation._id },
        status: 'OPEN',
      },
      { $set: { status: 'CLOSED' } },
      { session },
    )
    await RepairUpdate.create(
      [
        {
          repairRequest: repair._id,
          fromStatus: repair.status,
          toStatus: 'ACCEPTED',
          actor: customerId,
          note: 'Quotation accepted',
        },
      ],
      { session },
    )

    quotation.status = 'ACCEPTED'
    return { repair: acceptedRepair, quotation }
  })
}
