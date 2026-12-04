/**
 * Google Apps Script: Central Google Drive Upload & File Manager
 *
 * SETUP INSTRUCTIONS:
 * 1. Go to https://script.google.com and open your project (or create a new one).
 * 2. Delete any existing code in Code.gs and paste this entire script.
 * 3. Set TARGET_FOLDER_ID below to your Google Drive folder ID.
 *    (Currently set to: 18OjLrnmY41vUIiFu35mu_cSZ-lc_fsD1)
 * 4. Click "Deploy" -> "New deployment".
 * 5. Select type: "Web app".
 * 6. Set "Execute as": "Me".
 * 7. Set "Who has access": "Anyone".
 * 8. Click "Deploy", authorize Drive permissions, and copy the Web App URL.
 * 9. Paste that URL into your .env file as:
 *    GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_ID/exec
 */

const TARGET_FOLDER_ID = '18OjLrnmY41vUIiFu35mu_cSZ-lc_fsD1';

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getRootFolder(folderId) {
  const id = folderId || TARGET_FOLDER_ID;
  return DriveApp.getFolderById(id);
}

function findOrCreateSubFolder(parentFolder, name) {
  const folderName = name || 'Unnamed';
  const folders = parentFolder.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return parentFolder.createFolder(folderName);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'health';
    if (action === 'health') {
      const folder = getRootFolder(e && e.parameter && e.parameter.folderId);
      return jsonResponse({
        success: true,
        connected: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        folderMimeType: 'application/vnd.google-apps.folder',
      });
    }
    return jsonResponse({ success: true, message: 'Google Drive Apps Script is running.' });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;

    if (action === 'health') {
      const folder = getRootFolder(body.folderId);
      return jsonResponse({
        success: true,
        connected: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        folderMimeType: 'application/vnd.google-apps.folder',
      });
    }

    if (action === 'findOrCreateFolder') {
      const parent = getRootFolder(body.parentFolderId);
      const folder = findOrCreateSubFolder(parent, body.folderName);
      return jsonResponse({
        success: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
      });
    }

    if (action === 'getOrCreateEventYearFolder') {
      const root = getRootFolder(body.rootFolderId);
      const eventFolder = findOrCreateSubFolder(root, body.eventName || 'Unnamed Event');
      const yearFolder = findOrCreateSubFolder(eventFolder, body.yearName || 'General');
      return jsonResponse({
        success: true,
        eventFolderId: eventFolder.getId(),
        yearFolderId: yearFolder.getId(),
      });
    }

    if (action === 'upload') {
      const targetFolder = getRootFolder(body.folderId);
      const bytes = Utilities.base64Decode(body.base64Data);
      const blob = Utilities.newBlob(bytes, body.mimeType || 'application/octet-stream', body.fileName || 'file');
      const file = targetFolder.createFile(blob);

      let isPublic = false;
      if (body.isPublic) {
        try {
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          isPublic = true;
        } catch (permErr) {
          isPublic = false;
        }
      }

      return jsonResponse({
        success: true,
        fileId: file.getId(),
        fileName: file.getName(),
        mimeType: file.getMimeType(),
        size: file.getSize(),
        isPublic: isPublic,
        webViewLink: file.getUrl(),
        webContentLink: file.getDownloadUrl(),
        createdAt: file.getDateCreated().toISOString(),
      });
    }

    if (action === 'metadata') {
      const file = DriveApp.getFileById(body.fileId);
      return jsonResponse({
        success: true,
        id: file.getId(),
        name: file.getName(),
        mimeType: file.getMimeType(),
        size: file.getSize(),
        webViewLink: file.getUrl(),
        webContentLink: file.getDownloadUrl(),
        createdTime: file.getDateCreated().toISOString(),
        trashed: file.isTrashed(),
      });
    }

    if (action === 'download') {
      const file = DriveApp.getFileById(body.fileId);
      const blob = file.getBlob();
      const base64Data = Utilities.base64Encode(blob.getBytes());
      return jsonResponse({
        success: true,
        base64Data: base64Data,
        metadata: {
          id: file.getId(),
          name: file.getName(),
          mimeType: file.getMimeType(),
          size: file.getSize(),
          webViewLink: file.getUrl(),
          webContentLink: file.getDownloadUrl(),
          createdTime: file.getDateCreated().toISOString(),
          trashed: file.isTrashed(),
        },
      });
    }

    if (action === 'delete') {
      const file = DriveApp.getFileById(body.fileId);
      file.setTrashed(true);
      return jsonResponse({ success: true });
    }

    if (action === 'listFiles') {
      const folder = getRootFolder(body.folderId);
      const files = folder.getFiles();
      const result = [];
      while (files.hasNext()) {
        const f = files.next();
        result.push({ id: f.getId(), name: f.getName(), size: f.getSize() });
      }
      return jsonResponse({ success: true, files: result });
    }

    return jsonResponse({ success: false, message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message || String(err) });
  }
}
