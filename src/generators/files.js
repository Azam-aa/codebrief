const { makeTable } = require('../utils/formatter');

/**
 * Generates FILES.md content.
 * @param {object} analysis - Analysis results.
 * @returns {string} FILES.md content.
 */
function generate(analysis) {
  const { files } = analysis;
  const markdown = [];

  markdown.push('# File Reference\n');

  // 1. Summary Table
  markdown.push('## Summary Table');
  const summaryRows = [];

  for (const f of files) {
    const fileLink = `[${f.relativePath}](../${f.relativePath})`;
    
    // Guess Language based on extension
    let lang = 'Other';
    if (f.extension === '.js' || f.extension === '.jsx') lang = 'JavaScript';
    else if (f.extension === '.ts' || f.extension === '.tsx') lang = 'TypeScript';
    else if (f.extension === '.py') lang = 'Python';
    else if (f.extension === '.go') lang = 'Go';
    else if (f.extension === '.java') lang = 'Java';
    else if (f.extension === '.sol') lang = 'Solidity';
    else if (f.extension === '.json') lang = 'JSON';
    else if (f.extension === '.md') lang = 'Markdown';
    else if (f.extension === '.yml' || f.extension === '.yaml') lang = 'YAML';
    else if (f.extension === '.sh') lang = 'Shell';

    summaryRows.push([
      fileLink,
      f.fileType,
      f.lineCount,
      lang,
      f.description
    ]);
  }

  markdown.push(makeTable(['File', 'Type', 'Lines', 'Language', 'Description'], summaryRows) + '\n');

  // 2. Detailed Breakdown
  markdown.push('## Detailed Breakdown');
  for (const f of files) {
    markdown.push(`### ${f.filename}`);
    markdown.push(`- **Path**: [\`${f.relativePath}\`](../${f.relativePath})`);
    markdown.push(`- **Type**: ${f.fileType}`);
    markdown.push(`- **Lines**: ${f.lineCount}`);
    
    let lang = 'Other';
    if (f.extension === '.js' || f.extension === '.jsx') lang = 'JavaScript';
    else if (f.extension === '.ts' || f.extension === '.tsx') lang = 'TypeScript';
    else if (f.extension === '.py') lang = 'Python';
    else if (f.extension === '.go') lang = 'Go';
    else if (f.extension === '.java') lang = 'Java';
    else if (f.extension === '.sol') lang = 'Solidity';
    
    markdown.push(`- **Language**: ${lang}`);
    markdown.push(`- **Description**: ${f.description}`);
    markdown.push(`- **Key Exports**: ${f.exports.length > 0 ? f.exports.map(e => `\`${e}\``).join(', ') : '*None*'}`);
    markdown.push(`- **Key Imports**: ${f.imports.length > 0 ? f.imports.map(i => `\`${i}\``).join(', ') : '*None*'}`);
    markdown.push(''); // blank line separator
  }

  return markdown.join('\n');
}

module.exports = {
  generate
};
