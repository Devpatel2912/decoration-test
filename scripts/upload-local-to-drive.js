import fs from 'fs';
import path from 'path';
import '../config/dotenv.js';
import pool from '../config/db.js';
import {
  getGoogleDriveClient,
  getGoogleDriveFolderId,
  isAppsScriptConfigured,
  getAppsScriptUrl,
} from '../config/googleDrive.js';
import {
  findOrCreateFolder,
  testDriveConnectivity,
  uploadFileToDrive,
} from '../services/googleDrive.service.js';

const UPLOADS_ROOT = path.resolve('uploads');

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.rtf': 'application/rtf',
  '.odt': 'application/vnd.oasis.opendocument.text',
};

const getMimeType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
};

const folderCache = new Map();
const folderFilesCache = new Map();

/**
 * Resolves (and caches) a nested relative folder path under the Drive root folder.
 */
const resolveDriveFolder = async (relativeDir, rootFolderId) => {
  if (!relativeDir || relativeDir === '.') {
    return rootFolderId;
  }

  const normalized = relativeDir.split(path.sep).join('/');
  if (folderCache.has(normalized)) {
    return folderCache.get(normalized);
  }

  const parts = normalized.split('/').filter(Boolean);
  let currentParentId = rootFolderId;
  let builtPath = '';

  for (const part of parts) {
    builtPath = builtPath ? `${builtPath}/${part}` : part;
    if (folderCache.has(builtPath)) {
      currentParentId = folderCache.get(builtPath);
    } else {
      currentParentId = await findOrCreateFolder(part, currentParentId);
      folderCache.set(builtPath, currentParentId);
    }
  }

  return currentParentId;
};

/**
 * Lists and caches existing files (name -> fileId) in a Drive folder to avoid duplicates
 * and still allow updating database URLs for already-uploaded files.
 */
const getExistingFileMap = async (folderId, drive) => {
  if (folderFilesCache.has(folderId)) {
    return folderFilesCache.get(folderId);
  }

  const fileMap = new Map();
  if (isAppsScriptConfigured()) {
    const res = await fetch(getAppsScriptUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'listFiles', folderId }),
      redirect: 'follow',
    });
    const data = await res.json();
    if (data.success && Array.isArray(data.files)) {
      for (const f of data.files) {
        if (f.name && (f.id || f.fileId)) {
          fileMap.set(f.name, f.id || f.fileId);
        }
      }
    }
  } else if (drive) {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'files(id, name)',
      spaces: 'drive',
      pageSize: 1000,
    });
    if (res.data.files) {
      for (const f of res.data.files) {
        if (f.name && f.id) {
          fileMap.set(f.name, f.id);
        }
      }
    }
  }

  folderFilesCache.set(folderId, fileMap);
  return fileMap;
};

const DB_MEDIA_TARGETS = [
  { table: 'events', column: 'cover_image' },
  { table: 'design_images', column: 'image_url' },
  { table: 'final_decoration_images', column: 'image_url' },
  { table: 'event_cost_items', column: 'document_url' },
  { table: 'year_documents', column: 'file_url' },
  { table: 'inventory_items', column: 'item_image' },
];

/**
 * Updates any database rows referencing [localUrl] (e.g. /uploads/events/35/cover_image_35.jpg)
 * to the Google Drive URL (/api/uploads/<fileId>).
 */
const updateDatabaseMediaUrls = async (localUrl, driveUrl) => {
  let updatedRows = 0;
  for (const { table, column } of DB_MEDIA_TARGETS) {
    const res = await pool.query(
      `UPDATE ${table} SET ${column} = $1 WHERE ${column} = $2`,
      [driveUrl, localUrl]
    );
    updatedRows += res.rowCount || 0;
  }
  return updatedRows;
};

/**
 * Recursively collects all files under a directory.
 */
const collectFiles = (dir) => {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.DS_Store' || entry.name === 'Thumbs.db') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
};

const main = async () => {
  if (!fs.existsSync(UPLOADS_ROOT)) {
    console.log('No uploads directory found.');
    return;
  }

  const status = await testDriveConnectivity();
  const rootFolderId = status.folderId || getGoogleDriveFolderId();
  const drive = isAppsScriptConfigured() ? null : getGoogleDriveClient();
  console.log(`Connected to Google Drive folder "${status.folderName}" (${rootFolderId}) via ${isAppsScriptConfigured() ? 'Apps Script' : 'OAuth2'}`);

  const allFiles = collectFiles(UPLOADS_ROOT);
  console.log(`Found ${allFiles.length} file(s) in ${UPLOADS_ROOT}`);

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let dbRowsUpdated = 0;

  for (let i = 0; i < allFiles.length; i++) {
    const filePath = allFiles[i];
    const relPath = path.relative(UPLOADS_ROOT, filePath);
    const normalizedRelPath = relPath.split(path.sep).join('/');
    const localDbUrl = `/uploads/${normalizedRelPath}`;
    const relDir = path.dirname(relPath);
    const fileName = path.basename(filePath);
    const sanitizedName = fileName.replace(/[^\w.-]/g, '_');
    const mimeType = getMimeType(filePath);

    try {
      const targetFolderId = await resolveDriveFolder(relDir, rootFolderId);
      const existingMap = await getExistingFileMap(targetFolderId, drive);

      let fileId = existingMap.get(fileName) || existingMap.get(sanitizedName);
      if (fileId) {
        skipped++;
        if (skipped % 25 === 0 || skipped === 1) {
          console.log(`[${i + 1}/${allFiles.length}] Skipped (already on Drive): ${relPath} -> ${fileId}`);
        }
      } else {
        const buffer = fs.readFileSync(filePath);
        const result = await uploadFileToDrive({
          buffer,
          originalname: fileName,
          mimetype: mimeType,
          folderId: targetFolderId,
          isPublic: true,
        });

        fileId = result.fileId;
        existingMap.set(result.fileName || fileName, fileId);
        uploaded++;
        console.log(`[${i + 1}/${allFiles.length}] Uploaded (${result.size} bytes): ${relPath} -> ${fileId}`);
      }

      if (fileId) {
        const driveUrl = `/api/uploads/${fileId}`;
        const rows = await updateDatabaseMediaUrls(localDbUrl, driveUrl);
        if (rows > 0) {
          dbRowsUpdated += rows;
          console.log(`   ↳ Updated ${rows} DB row(s): ${localDbUrl} -> ${driveUrl}`);
        }
      }
    } catch (err) {
      failed++;
      console.error(`[${i + 1}/${allFiles.length}] FAILED: ${relPath} -> ${err.message}`);
    }
  }

  console.log('\n=== Upload Summary ===');
  console.log(`Total files:     ${allFiles.length}`);
  console.log(`Uploaded:        ${uploaded}`);
  console.log(`Skipped:         ${skipped}`);
  console.log(`Failed:          ${failed}`);
  console.log(`DB rows updated: ${dbRowsUpdated}`);
  await pool.end();
};

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
