'use strict';
// Run only on a managed HTTPS hosting service with TLS termination.
require('./hosted-access').createAccess(process.env.CHRONIQUES_ACCESS_CODE);
process.env.CHRONIQUES_HOSTED='1';
process.env.NODE_ENV='production';
process.env.CHRONIQUES_DIRECT='0';
require('./server');
