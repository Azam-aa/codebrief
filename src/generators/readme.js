const path = require('path');
const { makeTable, makeLink } = require('../utils/formatter');

/**
 * Generates README.md content.
 * @param {object} analysis - Compilation stats and metadata from analyzer.
 * @returns {string} Markdown content for README.md.
 */
function generate(analysis) {
  const { projectName, stack, stats, files, dependencies } = analysis;

  // 1. Title
  const markdown = [];
  markdown.push(`# ${projectName}\n`);

  // 2. Synthesize Description
  markdown.push('## What This Project Does');
  const entryPoints = files
    .filter(f => ['index.js', 'index.ts', 'main.go', 'main.py', 'server.js', 'server.ts', 'app.js', 'app.py', 'App.java'].includes(f.filename))
    .map(f => f.filename);
  const entryStr = entryPoints.length > 0 ? ` with key entry points like \`${entryPoints.join(', ')}\`` : '';
  const stackStr = stack.length > 0 ? ` using the ${stack.slice(0, 3).join(', ')} ecosystem` : '';

  let description = `This is a production-ready application called **${projectName}** built${stackStr}.${entryStr} `;
  description += `It features static code structures parsed recursively to ensure clarity, organization, and ease of deployment. `;
  description += `The codebase is equipped with automated tests, manifests, configurations, and core business logic.`;
  markdown.push(description + '\n');

  // 3. Tech Stack Table
  markdown.push('## Tech Stack');
  const stackRows = [];
  const runtime = dependencies.runtime || {};

  // Guess versions
  if (stack.includes('Node.js')) stackRows.push(['Environment', 'Node.js', '>=16.0.0']);
  if (stack.includes('React')) stackRows.push(['UI Library', 'React', runtime['react'] || 'latest']);
  if (stack.includes('Next.js')) stackRows.push(['Framework', 'Next.js', runtime['next'] || 'latest']);
  if (stack.includes('Express.js')) stackRows.push(['Web Framework', 'Express.js', runtime['express'] || 'latest']);
  if (stack.includes('Spring Boot')) stackRows.push(['Enterprise Framework', 'Spring Boot', runtime['org.springframework.boot:spring-boot-starter-web'] || 'latest']);
  if (stack.includes('Django')) stackRows.push(['Web Framework', 'Django', runtime['django'] || 'latest']);
  if (stack.includes('Flask')) stackRows.push(['Micro Framework', 'Flask', runtime['flask'] || 'latest']);
  if (stack.includes('FastAPI')) stackRows.push(['API Framework', 'FastAPI', runtime['fastapi'] || 'latest']);
  if (stack.includes('Go')) stackRows.push(['Language', 'Go', '1.16+']);
  if (stack.includes('Docker')) stackRows.push(['DevOps', 'Docker', 'latest']);
  if (stack.includes('Kubernetes')) stackRows.push(['DevOps', 'Kubernetes', 'latest']);
  if (stack.includes('Terraform')) stackRows.push(['Infrastructure', 'Terraform', 'latest']);

  // Add remaining stack elements without versions if not present
  for (const item of stack) {
    if (!stackRows.some(r => r[1] === item)) {
      stackRows.push(['Technology', item, 'Detected']);
    }
  }

  markdown.push(makeTable(['Category', 'Technology', 'Version'], stackRows) + '\n');

  // 4. Project Statistics
  markdown.push('## Project Statistics');
  
  // Format other languages list
  const totalLines = stats.totalLines || 1;
  const langList = Object.entries(stats.languages)
    .sort((a, b) => b[1] - a[1])
    .map(([lang, lines]) => `${lang} (${Math.round((lines / totalLines) * 100)}%)`)
    .join(', ');

  const statsRows = [
    ['Total Files', stats.totalFiles],
    ['Total Lines of Code', stats.totalLines],
    ['Primary Language', stats.primaryLanguage],
    ['Language Breakdown', langList],
    ['Test Files Count', stats.testFilesCount],
    ['Config Files Count', stats.configFilesCount],
    ['Last Modified', stats.lastModified.toISOString().split('T')[0]]
  ];
  markdown.push(makeTable(['Metric', 'Value'], statsRows) + '\n');

  // 5. Getting Started Commands
  markdown.push('## Getting Started');
  let setupCommands = '### Build & Run\n';
  if (stack.includes('Node.js')) {
    setupCommands += '```bash\nnpm install\nnpm run dev\n```';
  } else if (stack.includes('Spring Boot')) {
    if (stack.includes('Maven')) {
      setupCommands += '```bash\n./mvnw spring-boot:run\n```';
    } else {
      setupCommands += '```bash\n./gradlew bootRun\n```';
    }
  } else if (stack.includes('Python')) {
    setupCommands += '```bash\npip install -r requirements.txt\npython main.py\n```';
  } else if (stack.includes('Go')) {
    setupCommands += '```bash\ngo run .\n```';
  } else {
    setupCommands += '```bash\n# Standard run command\n```';
  }
  markdown.push(setupCommands + '\n');

  // 6. Project Structure
  markdown.push('## Project Structure');
  const topLevelDirs = new Set();
  for (const f of files) {
    const parts = f.relativePath.split('/');
    if (parts.length > 1) {
      topLevelDirs.add(parts[0]);
    }
  }

  const structureRows = [];
  for (const dir of Array.from(topLevelDirs).sort()) {
    let desc = `Contains project files related to \`${dir}\`.`;
    if (dir === 'src') desc = 'Core application source code.';
    else if (dir === 'bin') desc = 'CLI entry points and executable scripts.';
    else if (dir === 'test' || dir === 'tests') desc = 'Unit, integration, and performance test suites.';
    else if (dir === 'config') desc = 'System configuration and settings.';
    else if (dir === 'public') desc = 'Static assets and public web files.';
    structureRows.push([`\`${dir}/\``, desc]);
  }

  markdown.push(makeTable(['Folder', 'Description'], structureRows) + '\n');

  // 7. Key Entry Points
  markdown.push('## Key Entry Points');
  const entryRows = [];
  const entriesList = ['index.js', 'index.ts', 'main.go', 'main.py', 'server.js', 'server.ts', 'app.js', 'app.py', 'App.java'];
  
  for (const f of files) {
    if (entriesList.includes(f.filename)) {
      entryRows.push([`\`${f.relativePath}\``, `Primary entry point for the ${f.fileType.toLowerCase()} layer.`]);
    }
  }
  
  if (entryRows.length === 0) {
    // Pick the largest source file or first source file as possible entry point
    const srcFile = files.find(f => f.fileType === 'Source Code');
    if (srcFile) {
      entryRows.push([`\`${srcFile.relativePath}\``, 'Detected source file (potential entry point).']);
    }
  }

  markdown.push(makeTable(['File', 'Purpose'], entryRows) + '\n');

  return markdown.join('\n');
}

module.exports = {
  generate
};
