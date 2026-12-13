import Provider from '../models/Provider.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import {
  normalizePinCodeValues,
  normalizeServiceAreaValues,
} from '../utils/localityMatching.js'
import { getProviderRatingSummaries } from './reviewService.js'
import withTransaction from './transaction.js'

function providerNotFound() {
  return new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
}

function profileFields(provider, ownerName, rating) {
  return {
    _id: provider._id,
    ownerName,
    businessName: provider.businessName,
    description: provider.description,
    contactNumber: provider.contactNumber,
    shopAddress: provider.shopAddress ?? null,
    profileImage: provider.profileImage,
    serviceCategories: provider.serviceCategories,
    serviceAreas: provider.serviceAreas,
    cityWideCoverage: provider.cityWideCoverage,
    coverageCity: provider.coverageCity,
    coveredPinCodes: provider.coveredPinCodes,
    verificationStatus: provider.verificationStatus,
    rating,
  }
}

export async function getProviderProfile(userId) {
  const [provider, owner] = await Promise.all([
    Provider.findOne({ owner: userId }),
    User.findById(userId).select('name'),
  ])
  if (!provider || !owner) throw providerNotFound()

  const summaries = await getProviderRatingSummaries([provider._id])
  return profileFields(
    provider,
    owner.name,
    summaries.get(provider._id.toString()) ?? { average: null, count: 0 },
  )
}

export async function updateProviderProfile(userId, changes) {
  return withTransaction(async (session) => {
    const provider = await Provider.findOne({ owner: userId }).session(session)
    if (!provider) throw providerNotFound()

    const { ownerName, ...providerChanges } = changes
    if (ownerName) {
      await User.updateOne(
        { _id: userId },
        { $set: { name: ownerName } },
        { session, runValidators: true },
      )
    }

    if (providerChanges.serviceAreas) {
      providerChanges.normalizedServiceAreas = normalizeServiceAreaValues(
        providerChanges.serviceAreas,
      )
    }
    if (providerChanges.coveredPinCodes) {
      providerChanges.normalizedCoveredPinCodes = normalizePinCodeValues(
        providerChanges.coveredPinCodes,
      )
    }
    if (
      providerChanges.cityWideCoverage === true &&
      !providerChanges.coverageCity &&
      !provider.coverageCity
    ) {
      throw new AppError(
        'Coverage city is required for city-wide coverage',
        400,
        'COVERAGE_CITY_REQUIRED',
      )
    }
    if (providerChanges.cityWideCoverage === false) {
      providerChanges.coverageCity = ''
    }

    Object.assign(provider, providerChanges)
    await provider.save({ session })
  })
}
