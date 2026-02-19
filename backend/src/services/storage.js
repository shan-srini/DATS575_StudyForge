import { Storage } from '@google-cloud/storage';

const BUCKET_NAME = process.env.GCS_BUCKET_NAME;
const PROJECT_ID = process.env.GCP_PROJECT_ID;
let storage;

function getStorage() {
    if (!storage) {
        storage = new Storage({ projectId: PROJECT_ID });
    }
    return storage;
}

/**
 * Uploads a Buffer to Google Cloud Storage.
 * Returns the GCS URI and public URL.
 */
export async function uploadFile(buffer, originalName, contentType = 'text/plain') {
    if (!BUCKET_NAME) throw new Error('GCS_BUCKET_NAME environment variable is required');

    const gcs = getStorage();
    const bucket = gcs.bucket(BUCKET_NAME);
    const timestamp = Date.now();
    const destination = `uploads/${timestamp}-${originalName}`;
    const file = bucket.file(destination);

    await file.save(buffer, {
        metadata: {
            contentType,
        },
    });

    return {
        gcsUri: `gs://${BUCKET_NAME}/${destination}`,
        fileName: originalName,
        destination,
    };
}

/**
 * Reads a file's contents from GCS.
 */
export async function readFile(destination) {
    if (!BUCKET_NAME) throw new Error('GCS_BUCKET_NAME environment variable is required');

    const gcs = getStorage();
    const [contents] = await gcs.bucket(BUCKET_NAME).file(destination).download();
    return contents.toString('utf-8');
}
