/**
 * Formats a table in Markdown from headers and rows of cells.
 * @param {string[]} headers - Array of table headers.
 * @param {Array<Array<any>>} rows - 2D array of row cells.
 * @returns {string} Formatted Markdown table.
 */
function makeTable(headers, rows) {
  if (!rows || rows.length === 0) {
    return '*No data available.*';
  }

  const headerRow = '| ' + headers.join(' | ') + ' |';
  const separatorRow = '| ' + headers.map(() => '---').join(' | ') + ' |';
  const bodyRows = rows.map(row => {
    return '| ' + row.map(cell => {
      if (cell === undefined || cell === null) {
        return '';
      }
      const val = String(cell);
      // Escape pipe symbol to keep table structure intact
      return val.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
    }).join(' | ') + ' |';
  });

  return [headerRow, separatorRow, ...bodyRows].join('\n');
}

/**
 * Creates a Markdown code block.
 * @param {string} content - Code block content.
 * @param {string} language - Syntax highlighting language.
 * @returns {string} Formatted Markdown code block.
 */
function makeCodeBlock(content, language = '') {
  return '```' + language + '\n' + content + '\n```';
}

/**
 * Creates a Markdown link.
 * @param {string} text - Link text.
 * @param {string} url - Link URL.
 * @returns {string} Formatted Markdown link.
 */
function makeLink(text, url) {
  return `[${text}](${url})`;
}

/**
 * Escapes characters that have special meaning in Markdown.
 * @param {string} text - Raw text.
 * @returns {string} Escaped text.
 */
function escapeMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\*/g, '\\*')
    .replace(/_/g, '\\_')
    .replace(/`/g, '\\`')
    .replace(/#/g, '\\#')
    .replace(/[\[\]]/g, '\\$&');
}

module.exports = {
  makeTable,
  makeCodeBlock,
  makeLink,
  escapeMarkdown
};
