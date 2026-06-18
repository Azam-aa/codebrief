const fs = require('fs');
const path = require('path');
const { readFileSafely } = require('./utils/fileReader');
const { parseGitignore, shouldIgnore } = require('./utils/ignore');

/**
 * Scans a directory recursively and gathers all non-ignored file metadata and contents.
 * @param {string} scanRoot - Absolute path to the directory to scan.
 * @param {object} options - Options containing custom exclude patterns.
 * @param {string} [options.exclude] - Custom exclude pattern.
 * @returns {Array<object>} List of scanned file records.
 */
function scan(scanRoot, options = {}) {
  const fileList = [];
  const rootPath = path.resolve(scanRoot);

  // Read and parse .gitignore at root if it exists
  let gitignoreRules = [];
  const gitignorePath = path.join(rootPath, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const gitignoreContent = readFileSafely(gitignorePath);
    if (gitignoreContent) {
      gitignoreRules = parseGitignore(gitignoreContent);
    }
  }

  function walk(currentDir) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch (e) {
      // Permission denied or other errors
      return;
    }

    for (const entry of entries) {
      const entryPath = path.join(currentDir, entry.name);
      const relativePath = path.relative(rootPath, entryPath);

      // Skip symlinks to avoid infinite loops and complexity
      if (entry.isSymbolicLink()) {
        continue;
      }

      const isDir = entry.isDirectory();

      // Check if file or directory should be ignored
      if (shouldIgnore(relativePath, gitignoreRules, options.exclude, isDir)) {
        continue;
      }

      if (isDir) {
        walk(entryPath);
      } else if (entry.isFile()) {
        try {
          const stats = fs.statSync(entryPath);
          const content = readFileSafely(entryPath);

          // If content is null, it's either binary or too large. We skip it to keep static analysis light.
          if (content === null) {
            continue;
          }

          const lineCount = content === '' ? 0 : content.split(/\r?\n/).length;
          const extension = path.extname(entry.name).toLowerCase();

          fileList.push({
            path: entryPath,
            relativePath: relativePath.replace(/\\/g, '/'), // Force forward slashes
            extension,
            sizeBytes: stats.size,
            lineCount,
            content,
            mtime: stats.mtime
          });
        } catch (e) {
          // Skip if unable to read stats
        }
      }
    }
  }

  walk(rootPath);
  return fileList;
}

module.exports = {
  scan
};
