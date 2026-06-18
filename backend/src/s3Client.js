const {S3Client} = require('@aws-sdk/client-s3');
const config = require('./config');

const s3 = new S3Client({region: config.s3Region});

module.exports = s3;
