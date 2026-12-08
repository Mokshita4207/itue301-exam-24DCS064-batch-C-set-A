const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

/**
 * Register the parcel-booked event listener once at server startup.
 */
const registerNotificationListener = () => {
  if (isRegistered) {
    return;
  }
  isRegistered = true;

  parcelEvents.on('parcel-booked', (payload) => {
    try {
      const { trackingId, destinationCity, customerEmail } = payload || {};
      const startTime = new Date().toISOString();
      console.log(
        `[NOTIFY] start | ${startTime} | trackingId=${trackingId} | destination=${destinationCity} | email=${customerEmail}`
      );

      // Simulate a 2-second asynchronous notification task without blocking the HTTP response
      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(
            `[NOTIFY] done  | ${doneTime} | trackingId=${trackingId} | email=${customerEmail}`
          );
        } catch (innerErr) {
          console.error('[NOTIFY] error during completion:', innerErr.message);
        }
      }, 2000);
    } catch (err) {
      // Catch and log listener errors so they never crash the server
      console.error('[NOTIFY] listener error:', err.message);
    }
  });
};

module.exports = { registerNotificationListener };
