/**
 * Google Drive API Client for DriveVault
 * Simple & fast integration using API Key & Shared Folder ID ("Anyone with link").
 */

export class GoogleDriveClient {
  constructor(apiKey, folderId) {
    this.apiKey = apiKey?.trim() || "";
    this.folderId = folderId?.trim() || "";
  }

  /**
   * Validate credentials and folder access
   * @returns {Promise<{success: boolean, message: string, totalFiles?: number}>}
   */
  async testConnection() {
    if (!this.folderId || !this.apiKey) {
      return { success: false, message: "Folder ID dan Google Drive API Key wajib diisi." };
    }

    try {
      const url = `https://www.googleapis.com/drive/v3/files?q='${encodeURIComponent(this.folderId)}'+in+parents+and+trashed=false&fields=files(id,name,mimeType)&pageSize=10&key=${encodeURIComponent(this.apiKey)}`;
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        if (data.error?.status === "PERMISSION_DENIED" || res.status === 403) {
          return {
            success: false,
            message: "Akses ditolak (403). Pastikan folder Google Drive sudah diatur ke 'Siapa saja yang memiliki link' (Anyone with the link) dan Google Drive API sudah diaktifkan di Google Cloud Console."
          };
        }
        if (data.error?.code === 404) {
          return {
            success: false,
            message: "Folder ID tidak ditemukan di Google Drive. Periksa kembali kode ID folder."
          };
        }
        return {
          success: false,
          message: data.error?.message || `Error ${res.status}: Gagal menghubungi Google Drive`
        };
      }

      const files = data.files || [];
      return {
        success: true,
        message: `Koneksi Berhasil! Terhubung ke folder Google Drive 5TB kamu. Ditemukan ${files.length}+ file awal.`,
        totalFiles: files.length
      };
    } catch (err) {
      return {
        success: false,
        message: `Gagal menghubungkan ke jaringan: ${err.message}`
      };
    }
  }

  /**
   * Fetch all video files from the specified folder
   * @returns {Promise<Array>}
   */
  async fetchVideos() {
    if (!this.folderId || !this.apiKey) {
      throw new Error("Folder ID dan API Key belum dikonfigurasi.");
    }

    const query = `'${this.folderId}' in parents and trashed = false and (mimeType contains 'video/' or name contains '.mp4' or name contains '.mkv' or name contains '.mov' or name contains '.webm')`;
    const fields = "files(id,name,mimeType,thumbnailLink,size,createdTime,videoMediaMetadata,description,webViewLink)";
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=${encodeURIComponent(fields)}&orderBy=createdTime desc&pageSize=100&key=${encodeURIComponent(this.apiKey)}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error?.message || `HTTP Error ${res.status}`);
    }

    const rawFiles = data.files || [];
    return rawFiles.map((file) => this.formatVideoFile(file));
  }

  /**
   * Format Google Drive file object to normalized DriveVault video schema
   */
  formatVideoFile(file) {
    const rawName = file.name || "Untitled Video";
    const extension = rawName.split(".").pop().toUpperCase();
    const cleanTitle = rawName.replace(/\.[^/.]+$/, "").replace(/[-_.]+/g, " ");

    let resolution = "HD Video";
    let duration = "--:--";

    if (file.videoMediaMetadata) {
      const { width, height, durationMillis } = file.videoMediaMetadata;
      if (width && height) {
        if (width >= 3800 || height >= 2100) resolution = "4K UHD";
        else if (width >= 2500 || height >= 1400) resolution = "2K QHD";
        else if (width >= 1900 || height >= 1000) resolution = "1080p FHD";
        else if (width >= 1200 || height >= 700) resolution = "720p HD";
        else resolution = `${width}x${height}`;
      }

      if (durationMillis) {
        const totalSec = Math.floor(durationMillis / 1000);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        const hrs = Math.floor(mins / 60);
        if (hrs > 0) {
          duration = `${hrs}:${String(mins % 60).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        } else {
          duration = `${mins}:${String(secs).padStart(2, "0")}`;
        }
      }
    }

    // Use authentic Google Drive thumbnailLink without breaking signatures
    let thumbnail = file.thumbnailLink || `https://drive.google.com/thumbnail?id=${file.id}&sz=w600`;

    const tags = [extension];
    if (resolution.includes("4K") || resolution.includes("8K")) tags.push("4K UHD");
    if (file.videoMediaMetadata?.height >= 1080) tags.push("FHD");

    const apiStream = this.apiKey
      ? `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&key=${this.apiKey}`
      : `https://drive.google.com/uc?export=download&id=${file.id}`;

    return {
      id: file.id,
      driveId: file.id,
      name: rawName,
      title: cleanTitle,
      category: "Personal Vault",
      size: Number(file.size || 0),
      createdTime: file.createdTime || new Date().toISOString(),
      mimeType: file.mimeType || "video/mp4",
      duration: duration,
      resolution: resolution,
      description: file.description || `File video di Google Drive 5TB (${extension}).`,
      thumbnail: thumbnail,
      streamUrl: `https://drive.google.com/file/d/${file.id}/preview`,
      directStreamUrl: apiStream,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${file.id}`,
      webViewUrl: file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`,
      isGoogleDrive: true,
      tags: tags
    };
  }
}

/**
 * Format bytes to readable string (e.g. 1.25 GB, 500 MB)
 */
export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

/**
 * Format date to Indonesian localized date
 */
export function formatDate(dateString) {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  } catch {
    return dateString;
  }
}
