import {execSync} from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const BUCKET = "ev-chargers-web-local";
const CONTENT_TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const s3 = new S3Client({ forcePathStyle: true });

for (const file of await readdir("web")) {
  const extension = file.slice(file.lastIndexOf("."));

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: file,
      Body: await readFile(`web/${file}`),
      ContentType: CONTENT_TYPES[extension] ?? "application/octet-stream",
    }),
  );

  console.log("Uploaded", file);
}

const info = execSync("serverless info --stage local", {encoding: "utf8"});
const apiId = info.match(/https:\/\/([a-f0-9]+)\.execute-api\./)?.[1];
console.log(`\nOpen http://${BUCKET}.s3-website.localhost:4566/index.html?api=http://${apiId}.execute-api.localhost:4566`);

//console.log(`Open http://${BUCKET}.s3-website.localhost:4566/index.html?api=<API URL from npm run url>`);
