/**
 * Validates parcel booking payload before any database call.
 * Checks destinationCity, weightKg (number), and serviceType.
 */
const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string.',
    });
  }

  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    Number.isNaN(Number(weightKg)) ||
    !Number.isFinite(Number(weightKg))
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number.',
    });
  }

  const numericWeight = Number(weightKg);
  if (numericWeight < 0.1 || numericWeight > 30) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be between 0.1 and 30 kg.',
    });
  }

  const allowedServices = ['standard', 'express'];
  if (!serviceType || !allowedServices.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either "standard" or "express".',
    });
  }

  return next();
};

module.exports = validateParcel;
