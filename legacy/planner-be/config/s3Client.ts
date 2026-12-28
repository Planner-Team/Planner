import dotenv from "dotenv";
import {S3Client} from '@aws-sdk/client-s3';
// const { S3Client } = require("@aws-sdk/client-s3");
dotenv.config();

const endPoint = process.env.S3_ENDPOINT;
const accessKey = process.env.ACCESS_KEY;
const secretKey = process.env.SECRET_KEY;
const region = "us-east-1";

const credentials = {
  accessKeyId: accessKey,
  secretAccessKey: secretKey,
};

const s3Client = new S3Client({
  endpoint: endPoint,
  credentials,
  region,
  forcePathStyle: true,
});

// module.exports = s3Client;
export { s3Client };

