const EventEmitter = require('events');

/**
 * Custom EventEmitter class for SwiftParcel domain events.
 */
class ParcelEventEmitter extends EventEmitter {}

// Export a single shared instance across the application
module.exports = new ParcelEventEmitter();
