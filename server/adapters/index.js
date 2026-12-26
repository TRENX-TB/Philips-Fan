'use strict';
const log = require('../log');

function createAdapter(settings, slots) {
  switch (settings.backend) {
    case 'philips': return new (require('./philips').PhilipsAdapter)(settings, log('philips'), slots);
    default: return new (require('./mock').MockAdapter)(settings, log('mock'), slots);
  }
}

module.exports = { createAdapter };
