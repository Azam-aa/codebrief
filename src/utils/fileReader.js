const fs = require('fs');

/**
 * Checks if a buffer represents binary data by checking for null bytes.
 * @param {Buffer} buffer - The file buffer.
 * @returns {boolean} True if binary, false otherwise.
 */
function isBinaryBuffer(buffer) {
  const end = Math.min(buffer.length, 1024);
  for (let i = 0; i < end; i++) {
    if (buffer[i] === 0) {
      return true;
    }
  }
  return false;
}

/**
 * Safely reads the text content of a file. Returns null if binary or if read fails.
 * @param {string} filePath - Absolute path to the file.
 * @returns {string|null} File content as a UTF-8 string, or null.
 */
function readFileSafely(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      return null;
    }
    // Limit reading size to prevent running out of memory on huge log/data files
    if (stat.size > 10 * 1024 * 1024) { // 10MB limit
      return null;
    }
    const buffer = fs.readFileSync(filePath);
    if (isBinaryBuffer(buffer)) {
      return null;
    }
    return buffer.toString('utf8');
  } catch (error) {
    return null;
  }
}

module.exports = {
  readFileSafely,
  isBinaryBuffer
};
