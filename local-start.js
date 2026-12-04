'use strict';
process.env.CHRONIQUES_DIRECT='1';
process.env.NODE_ENV='development';
if(process.env.PORT===undefined)process.env.PORT='0';
require('./server.js');
