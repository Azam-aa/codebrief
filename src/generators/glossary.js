const { makeTable } = require('../utils/formatter');

/**
 * Generates GLOSSARY.md content.
 * @param {object} analysis - Analysis results.
 * @returns {string} GLOSSARY.md content.
 */
function generate(analysis) {
  const { classes, functions, terms, routes, dbModels } = analysis;
  const markdown = [];

  markdown.push('# Project Glossary\n');

  // 1. Classes & Models
  markdown.push('## Classes & Models');
  if (classes.length === 0) {
    markdown.push('*No class declarations detected in the scanned source files.*\n');
  } else {
    for (const c of classes) {
      markdown.push(`### ${c.name}`);
      markdown.push(`- **Location**: [\`${c.file}\`](../${c.file})`);
      markdown.push(`- **Purpose**: Defines standard object structure and operational procedures for \`${c.name}\` models.`);
      markdown.push('');
    }
  }

  // 2. Key Functions
  markdown.push('## Key Functions');
  const topFuncs = functions.slice(0, 20);
  if (topFuncs.length === 0) {
    markdown.push('*No exported functions detected in the scanned source files.*\n');
  } else {
    for (const f of topFuncs) {
      markdown.push(`### ${f.name}`);
      markdown.push(`- **Location**: [\`${f.file}\`](../${f.file})`);
      markdown.push(`- **Reference Count**: ${f.refsCount} call site(s) across other files.`);
      markdown.push(`- **Purpose**: Core functional routine executing operations related to ${f.name.replace(/([A-Z])/g, ' $1').toLowerCase()}.`);
      markdown.push('');
    }
  }

  // 3. Project-Specific Terms
  markdown.push('## Project-Specific Terms');
  const termRows = [];
  const termList = Object.values(terms).sort((a, b) => b.count - a.count);

  for (const t of termList) {
    termRows.push([
      `**${t.word}**`,
      t.type,
      `[\`${t.location}\`](../${t.location})`,
      `Domain terminology corresponding to "${t.word}" identified ${t.count} times in folder structures and API symbols.`
    ]);
  }

  if (termRows.length === 0) {
    termRows.push(['*None*', '-', '-', 'No recurring domain-specific vocabulary tokens detected.']);
  }

  markdown.push(makeTable(['Term', 'Type', 'Location', 'Description'], termRows) + '\n');

  // 4. API Endpoints
  markdown.push('## API Endpoints');
  const routeRows = [];
  for (const r of routes) {
    routeRows.push([
      `\`${r.method}\``,
      `\`${r.path}\``,
      `[\`${r.file}\`](../${r.file})`,
      `Handles backend route mapping logic for endpoint \`${r.path}\`.`
    ]);
  }

  if (routeRows.length === 0) {
    routeRows.push(['*None*', '-', '-', 'No backend HTTP routing mapping schemas identified.']);
  }

  markdown.push(makeTable(['Method', 'Path', 'File', 'Description'], routeRows) + '\n');

  // 5. Database Models/Entities
  markdown.push('## Database Models/Entities');
  const dbRows = [];
  for (const d of dbModels) {
    const fieldsStr = d.fields.length > 0 ? d.fields.map(f => `\`${f}\``).join(', ') : '*None*';
    dbRows.push([
      `\`${d.name}\``,
      fieldsStr,
      `[\`${d.file}\`](../${d.file})`
    ]);
  }

  if (dbRows.length === 0) {
    dbRows.push(['*None*', '-', '-']);
  }

  markdown.push(makeTable(['Model', 'Fields Detected', 'File'], dbRows) + '\n');

  return markdown.join('\n');
}

module.exports = {
  generate
};
