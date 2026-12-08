const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const generateTrackingId = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
};

const findParcelByIdOrTracking = async (idOrTracking) => {
  if (mongoose.Types.ObjectId.isValid(idOrTracking)) {
    return Parcel.findById(idOrTracking);
  }
  return Parcel.findOne({ trackingId: idOrTracking });
};

/**
 * POST /api/v1/parcels (Customer)
 * Validates origin hub, computes charge server-side, saves parcel,
 * emits parcel-booked event asynchronously, and returns 201 immediately.
 */
const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required.',
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Origin hub not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is not currently operational.',
      });
    }

    // Always compute charge on the server and ignore any client-supplied charge
    const numericWeight = Number(weightKg);
    let calculatedCharge = 50 + 20 * numericWeight;
    if (serviceType === 'express') {
      calculatedCharge *= 1.5;
    }
    calculatedCharge = Math.round(calculatedCharge);

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge: calculatedCharge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Emit asynchronously without awaiting notification completion
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown',
    });

    return res.status(201).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/parcels/my (Customer)
 * Lists parcels owned by req.user.id sorted newest first, with originHubId populated.
 */
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/cancel (Owner only)
 * Cancels a parcel only if owned by req.user.id and status is "booked".
 */
const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this parcel.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel with status "${parcel.status}". Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/status (Agent only)
 * Advances parcel status strictly along FLOW one step at a time.
 */
const updateParcelStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const parcel = await findParcelByIdOrTracking(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const nextIndex = FLOW.indexOf(status);

    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${status}".`,
      });
    }

    parcel.status = status;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
