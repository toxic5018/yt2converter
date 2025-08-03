// functions/index.js

const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();
const { Storage } = require('@google-cloud/storage'); // For Firebase Storage
const storage = new Storage();

// You'll need to install ytdl-core and fluent-ffmpeg
// npm install ytdl-core fluent-ffmpeg
// Make sure to include 'ffmpeg-static' or provide ffmpeg path if not on typical systems
const ytdl = require('ytdl-core');
const ffmpeg = require('fluent-ffmpeg');

// Point ffmpeg to a static binary if running locally or in environments where it's not globally installed
// For Cloud Functions, you might need to bundle a specific FFmpeg binary or use a pre-built image
// A common approach for Cloud Functions is to use a custom runtime or a pre-built FFmpeg layer.
// For simplicity in this example, we assume ffmpeg is accessible.
// If you face issues, consider using an ffmpeg binary packaged with your function or a dedicated service.
// A common pattern: ffmpeg.setFfmpegPath('/usr/bin/ffmpeg'); (for Linux environments like Cloud Functions)

// Function to validate URL
function isValidYouTubeUrl(url) {
    // Regex based on ytdl-core's internal validation, simplified
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    return regex.test(url);
}

// Helper to sanitize filename
function sanitizeFilename(filename) {
    return filename.replace(/[^a-zA-Z0-9.\- ]/g, '_'); // Replace invalid chars with underscore
}

// Main Cloud Function for YouTube Conversion
exports.convertYouTubeVideo = functions.runWith({
    timeoutSeconds: 300, // 5 minutes timeout for potentially long conversions
    memory: '1GB', // Increase memory for video processing
}).https.onCall(async (data, context) => {
    // 1. Authenticate user (optional, but good practice for production)
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }

    const { videoUrl, format } = data;

    // 2. Validate input
    if (!videoUrl || !format) {
        throw new functions.https.HttpsError('invalid-argument', 'Video URL and format are required.');
    }
    if (!isValidYouTubeUrl(videoUrl)) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid YouTube URL provided.');
    }
    if (format !== 'MP3' && format !== 'MP4') {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid format. Must be MP3 or MP4.');
    }

    try {
        const info = await ytdl.getInfo(videoUrl);
        const videoTitle = info.videoDetails.title;
        const sanitizedTitle = sanitizeFilename(videoTitle);
        const videoId = info.videoDetails.videoId;

        // Ensure a unique filename to avoid conflicts in Storage
        const timestamp = Date.now();
        const outputFilename = `${sanitizedTitle}-${videoId}-${timestamp}.${format.toLowerCase()}`;
        const bucket = admin.storage().bucket();
        const file = bucket.file(`conversions/${outputFilename}`);

        // Create a write stream for Firebase Storage
        const writeStream = file.createWriteStream({
            metadata: {
                contentType: format === 'MP3' ? 'audio/mpeg' : 'video/mp4',
            },
        });

        // Conversion logic
        return new Promise((resolve, reject) => {
            if (format === 'MP3') {
                ffmpeg(ytdl(videoUrl, { quality: 'highestaudio' }))
                    .audioBitrate(128) // Standard MP3 bitrate
                    .format('mp3')
                    .on('end', async () => {
                        console.log('MP3 conversion finished for:', videoTitle);
                        // Get signed URL for download
                        const [url] = await file.getSignedUrl({
                            action: 'read',
                            expires: Date.now() + 1000 * 60 * 60 // URL valid for 1 hour
                        });
                        resolve({ success: true, downloadUrl: url, filename: outputFilename });
                    })
                    .on('error', (err) => {
                        console.error('Error during MP3 conversion:', err.message);
                        reject(new functions.https.HttpsError('internal', 'MP3 conversion failed.', err.message));
                    })
                    .pipe(writeStream, { end: true }); // Pipe directly to Storage
            } else { // MP4 conversion
                ffmpeg(ytdl(videoUrl, { quality: 'highestvideo', filter: 'videoonly' }))
                    .input(ytdl(videoUrl, { quality: 'highestaudio', filter: 'audioonly' })) // Add audio stream
                    .outputOptions(['-c:v libx264', '-preset superfast', '-crf 23', '-c:a aac', '-b:a 128k']) // H.264 video, AAC audio
                    .format('mp4')
                    .on('end', async () => {
                        console.log('MP4 conversion finished for:', videoTitle);
                        const [url] = await file.getSignedUrl({
                            action: 'read',
                            expires: Date.now() + 1000 * 60 * 60
                        });
                        resolve({ success: true, downloadUrl: url, filename: outputFilename });
                    })
                    .on('error', (err) => {
                        console.error('Error during MP4 conversion:', err.message);
                        reject(new functions.https.HttpsError('internal', 'MP4 conversion failed.', err.message));
                    })
                    .pipe(writeStream, { end: true }); // Pipe directly to Storage
            }
        });

    } catch (error) {
        console.error('Overall function error:', error.message);
        if (error.code === 'ERR_YTDL_NO_FORMAT') {
            throw new functions.https.HttpsError('not-found', 'No suitable format found for video. It might be private, age-restricted, or unavailable.');
        }
        throw new functions.https.HttpsError('internal', 'Failed to process video.', error.message);
    }
});