const path = require('path');
const { makeTable } = require('../utils/formatter');

/**
 * Generates ARCHITECTURE.md content.
 * @param {object} analysis - Analysis results.
 * @returns {string} ARCHITECTURE.md content.
 */
function generate(analysis) {
  const { stack, files, dependencies } = analysis;
  const markdown = [];

  markdown.push('# Architecture Overview\n');

  // 1. Detected Architecture Pattern
  markdown.push('## Detected Architecture Pattern');
  let pattern = 'Layered / Modular Monolith';
  let explanation = 'The project is organized in a modular structure with dedicated directories for logic, scripts, and utilities.';

  const lowPaths = files.map(f => f.relativePath.toLowerCase());
  const hasNext = stack.includes('Next.js');
  const hasExpress = stack.includes('Express.js') || stack.includes('Gin') || stack.includes('Flask') || stack.includes('FastAPI');
  const hasMvc = lowPaths.some(p => p.includes('/routes') || p.includes('/controllers')) && lowPaths.some(p => p.includes('/models'));

  if (hasNext) {
    pattern = 'JAMstack / Serverless Web App';
    explanation = 'Detected Next.js framework which relies on React-based client/server rendering, static page generation, and API routes.';
  } else if (hasMvc) {
    pattern = 'Model-View-Controller (MVC) Pattern';
    explanation = 'Detected separation between routing/controllers and data representations/models in folders like routes, controllers, and models.';
  } else if (stack.includes('Spring Boot') || stack.includes('Java')) {
    pattern = 'N-Tier / Layered Architecture';
    explanation = 'Detected standard Java enterprise pattern containing Controller, Service, and Repository layers for clean separation of concerns.';
  } else if (hasExpress) {
    pattern = 'Controller-Service-Repository Router Pattern';
    explanation = 'Detected route-based backend API pattern containing controllers or handlers communicating with service layers.';
  }

  markdown.push(`**Pattern**: ${pattern}`);
  markdown.push(`${explanation}\n`);

  // 2. Full Folder Structure
  markdown.push('## Full Folder Structure');
  const folders = new Set();
  for (const f of files) {
    const dir = path.dirname(f.relativePath).replace(/\\/g, '/');
    if (dir && dir !== '.') {
      const parts = dir.split('/');
      let currentPath = '';
      for (const p of parts) {
        currentPath = currentPath ? `${currentPath}/${p}` : p;
        folders.add(currentPath);
      }
    }
  }

  const sortedFolders = Array.from(folders).sort();
  let folderTreeStr = '```\nproject-root/\n';
  const folderDescriptions = [];

  for (const folder of sortedFolders) {
    const depth = folder.split('/').length;
    const indent = '  '.repeat(depth);
    const basename = path.basename(folder);
    folderTreeStr += `${indent}├── ${basename}/\n`;

    let desc = `Subdirectory for ${basename} modules.`;
    if (folder.endsWith('/utils') || folder === 'utils') desc = 'Helper functions and shared utilities.';
    else if (folder.endsWith('/generators') || folder === 'generators') desc = 'Sub-modules responsible for rendering specific documents.';
    else if (folder.endsWith('/bin') || folder === 'bin') desc = 'CLI executable binary scripts.';
    else if (folder.endsWith('/src') || folder === 'src') desc = 'Core application source files.';
    else if (folder.endsWith('/test') || folder === 'test' || folder === 'tests') desc = 'Testing infrastructure and mocks.';
    else if (folder.endsWith('/fixtures') || folder.includes('/fixtures')) desc = 'Test fixture sample data sets.';
    else if (folder.endsWith('/routes') || folder.includes('/routes')) desc = 'API route definitions and URL mapping.';
    else if (folder.endsWith('/controllers') || folder.includes('/controllers')) desc = 'API request orchestrators and validation logic.';
    else if (folder.endsWith('/models') || folder.includes('/models')) desc = 'Database schemas and data representations.';
    else if (folder.endsWith('/services') || folder.includes('/services')) desc = 'Core business logic operations.';

    folderDescriptions.push([`\`${folder}/\``, desc]);
  }
  folderTreeStr += '```';
  markdown.push(folderTreeStr);
  markdown.push('\n**Folder Directory List**:');
  markdown.push(makeTable(['Directory', 'Description'], folderDescriptions) + '\n');

  // 3. Data Flow
  markdown.push('## Data Flow');
  let dataFlowText = '';
  if (stack.includes('Express.js') || stack.includes('FastAPI') || stack.includes('Flask') || stack.includes('Gin')) {
    dataFlowText = `1. **Client Trigger**: Client sends an HTTP request (e.g. GET, POST) to the host.
2. **Routing Layer**: Router intercepts URL, runs middleware (auth, logging), and targets a Controller.
3. **Controller/Service**: Controller parses payload, validates parameters, and delegates to a service.
4. **Data Access / Response**: Service runs database calls, gets models, formats output, and responds to the client.`;
  } else if (stack.includes('Next.js')) {
    dataFlowText = `1. **Request Reception**: User navigates to a route or triggers an API route.
2. **Server/Client Components**: Server Components fetch database data directly; API routes process serverless backend execution.
3. **Client UI Render**: UI page renders components and displays static or dynamic elements.`;
  } else if (stack.includes('Spring Boot')) {
    dataFlowText = `1. **Servlet Request**: HTTP client connects to spring servlet engine.
2. **Spring Controller**: Annotations dispatch requests to \`@RestController\` mapping.
3. **Service Layer**: Business operations run transaction-wrapped database routines.
4. **Repository & DB**: \`@Repository\` fetches database rows and maps them to entities.`;
  } else {
    dataFlowText = `1. **CLI Trigger**: User runs command-line script in terminal.
2. **Option Parsing**: Entrypoint parses flags and configures run context options.
3. **Core Orchestration**: Main script spins up workers (file system traversal, parsers).
4. **Output Generation**: Results are structured and printed or saved to target directories.`;
  }
  markdown.push(dataFlowText + '\n');

  // 4. Technology Layers
  markdown.push('## Technology Layers');
  const layers = [];
  const sourceFiles = files.filter(f => f.fileType === 'Source Code' || f.fileType === 'Service / Utility');
  const manifestFiles = files.filter(f => f.fileType === 'Project Manifest');

  if (sourceFiles.length > 0) {
    layers.push(['Core Engine / Logic', stack.slice(0, 2).join(', '), 'Executes business logic, scans, and parses files.']);
  }
  if (files.some(f => f.fileType === 'API Route / Controller')) {
    layers.push(['API / Controller Layer', 'Express/Spring/FastAPI Mappings', 'Directs HTTP paths and handles routing maps.']);
  }
  if (files.some(f => f.fileType === 'UI Component / Page')) {
    layers.push(['Client / User Interface', 'React / Next.js Components', 'Renders views and interface controls.']);
  }
  if (manifestFiles.length > 0) {
    layers.push(['Build / Dependency Config', manifestFiles.map(f => f.filename).join(', '), 'Configures third party package dependencies.']);
  }

  markdown.push(makeTable(['Layer', 'Technology', 'Purpose'], layers) + '\n');

  // 5. External Integrations
  markdown.push('## External Integrations Detected');
  const integrations = [];
  const allContents = files.map(f => f.content || '').join('\n');

  if (allContents.includes('axios') || allContents.includes('fetch(')) {
    integrations.push(['HTTP Clients', 'Axios/Fetch API', 'Performs HTTP requests to external web APIs.']);
  }
  if (allContents.includes('mongoose') || allContents.includes('mongodb://')) {
    integrations.push(['Database (MongoDB)', 'Mongoose ODM', 'Persists and queries document objects.']);
  }
  if (allContents.includes('pg') || allContents.includes('postgresql') || allContents.includes('mysql')) {
    integrations.push(['Database (SQL)', 'PostgreSQL / MySQL Driver', 'Manages relational databases.']);
  }
  if (allContents.includes('redis') || allContents.includes('ioredis')) {
    integrations.push(['Caching Server', 'Redis', 'Quick key-value store cache queries.']);
  }
  if (allContents.includes('@solana') || allContents.includes('web3.js')) {
    integrations.push(['Solana Web3 SDK', '@solana/web3.js', 'Connects to Solana blockchain RPC node providers.']);
  }
  if (allContents.includes('ethers') || allContents.includes('hardhat')) {
    integrations.push(['Ethereum Web3 SDK', 'Ethers.js / Hardhat', 'Interacts with Ethereum smart contracts.']);
  }

  if (integrations.length === 0) {
    integrations.push(['None', 'Standard Local System', 'No external HTTP or cloud database SDKs detected.']);
  }

  markdown.push(makeTable(['Integration Type', 'Provider / SDK', 'Usage Description'], integrations) + '\n');

  // 6. Configuration Files Found
  markdown.push('## Configuration Files Found');
  const configRows = [];
  for (const f of files) {
    if (f.fileType === 'Configuration' || f.fileType === 'Project Manifest') {
      let desc = 'Configures project parameters.';
      if (f.filename === 'package.json') desc = 'Node.js dependencies and package metadata.';
      else if (f.filename === 'pom.xml') desc = 'Maven package structure and plugin setup.';
      else if (f.filename === 'go.mod') desc = 'Go module registry and vendor versions.';
      else if (f.filename === 'requirements.txt') desc = 'Python external dependency list.';
      else if (f.filename === '.gitignore') desc = 'Lists files and folders ignored by git.';
      configRows.push([`\`${f.relativePath}\``, desc]);
    }
  }

  if (configRows.length === 0) {
    configRows.push(['No Configuration Files', 'No dedicated manifest or YAML config files detected.']);
  }

  markdown.push(makeTable(['Configuration File', 'Purpose'], configRows) + '\n');

  // 7. Top Dependencies
  markdown.push('## Top Dependencies');
  const depRows = [];
  const runDeps = Object.entries(dependencies.runtime || {});
  
  // Sort runDeps or take top 15
  const topDeps = runDeps.slice(0, 15);
  for (const [pkg, version] of topDeps) {
    depRows.push([pkg, version, 'Runtime Dependency']);
  }

  if (depRows.length === 0) {
    depRows.push(['None', '-', 'No external dependencies declared in manifests.']);
  }

  markdown.push(makeTable(['Package', 'Version', 'Type'], depRows) + '\n');

  return markdown.join('\n');
}

module.exports = {
  generate
};
