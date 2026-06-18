const path = require('path');
const fs = require('fs');

// Default directories to skip (lowercased/standardized)
const DEFAULT_IGNORED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', 'target',
  '__pycache__', '.gradle', 'venv', 'coverage', '.nyc_output',
  'out', '.turbo', '.vercel', 'vendor', 'bin', 'pkg', 'codebase-info'
]);

// Default binary extensions to skip
const BINARY_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.mp4',
  '.zip', '.jar', '.class', '.pyc', '.exe', '.dll', '.so', '.o', '.a', '.pdf', '.webp'
]);

/**
 * Parses .gitignore file contents into an array of rule objects.
 * @param {string} gitignoreContent - Content of the .gitignore file.
 * @returns {Array<{pattern: string, regex: RegExp, isNegated: boolean}>} Array of rule objects.
 */
function parseGitignore(gitignoreContent) {
  const rules = [];
  if (!gitignoreContent) return rules;

  const lines = gitignoreContent.split(/\r?\n/);
  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;

    let isNegated = false;
    if (line.startsWith('!')) {
      isNegated = true;
      line = line.slice(1);
    }

    // Convert wildcards to regexes
    let regexStr = line
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // escape regex characters except * and ?
      .replace(/\*/g, '.*')               // wildcard *
      .replace(/\?/g, '.');               // wildcard ?

    const isRootRelative = line.startsWith('/') || (line.includes('/') && !line.endsWith('/'));

    if (line.endsWith('/')) {
      regexStr += '?.*';
    }

    if (isRootRelative) {
      if (regexStr.startsWith('\\/')) {
        regexStr = '^' + regexStr.slice(2);
      } else {
        regexStr = '^' + regexStr;
      }
    } else {
      if (!regexStr.startsWith('.*')) {
        regexStr = '(?:^|\\/)' + regexStr;
      }
    }

    // Match either end of string or a trailing slash (e.g. nested files)
    regexStr += '(?:$|\\/)';

    try {
      rules.push({
        pattern: line,
        regex: new RegExp(regexStr),
        isNegated
      });
    } catch (e) {
      // Ignore invalid regex patterns
    }
  }
  return rules;
}

/**
 * Determines whether a given relative path (file or folder) should be ignored.
 * @param {string} relativePath - Path relative to the scan root (with forward slashes).
 * @param {Array} gitignoreRules - Array of rules parsed by parseGitignore.
 * @param {string|null} customExclude - Custom exclude string pattern from arguments.
 * @param {boolean} isDir - Whether the path is a directory.
 * @returns {boolean} True if the path should be ignored, false otherwise.
 */
function shouldIgnore(relativePath, gitignoreRules = [], customExclude = null, isDir = false) {
  // Standardize path separators to forward slash
  const normalizedPath = relativePath.replace(/\\/g, '/');

  // 1. Check custom exclude pattern (if provided)
  if (customExclude) {
    const cleanPattern = customExclude.replace(/\\/g, '/');
    if (normalizedPath.includes(cleanPattern)) {
      return true;
    }
    // simple glob check
    try {
      const globRegex = new RegExp(cleanPattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*'));
      if (globRegex.test(normalizedPath)) {
        return true;
      }
    } catch (e) {}
  }

  // 2. Check default ignored directories
  const segments = normalizedPath.split('/');
  for (const segment of segments) {
    if (DEFAULT_IGNORED_DIRS.has(segment)) {
      return true;
    }
  }

  // 3. Check binary file extensions
  if (!isDir) {
    const ext = path.extname(normalizedPath).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) {
      return true;
    }
  }

  // 4. Check gitignore rules (last match wins in gitignore rules)
  let ignored = false;
  for (const rule of gitignoreRules) {
    if (rule.regex.test(normalizedPath)) {
      ignored = !rule.isNegated;
    }
  }

  return ignored;
}

module.exports = {
  parseGitignore,
  shouldIgnore,
  DEFAULT_IGNORED_DIRS,
  BINARY_EXTENSIONS
};
