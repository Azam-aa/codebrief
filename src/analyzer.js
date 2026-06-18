const path = require('path');

/**
 * Analyzes the scanned files to detect technology stacks, classify files,
 * extract metadata (imports/exports), and generate descriptive stats.
 * @param {Array<object>} files - Scanned file records.
 * @param {string} rootDirName - Name of the project root directory.
 * @returns {object} Analysis result containing stack, file classifications, and glossary info.
 */
function analyze(files, rootDirName) {
  const analysis = {
    projectName: rootDirName || 'Unknown Project',
    stack: [],
    stats: {
      totalFiles: files.length,
      totalLines: 0,
      languages: {},
      primaryLanguage: 'Unknown',
      testFilesCount: 0,
      configFilesCount: 0,
      lastModified: null
    },
    files: [],
    dependencies: {
      runtime: {},
      dev: {}
    },
    classes: [],     // { name, file, methods }
    functions: [],   // { name, file, refsCount }
    routes: [],      // { method, path, file }
    dbModels: [],    // { name, fields, file }
    envVars: [],     // { name, file }
    terms: {}        // Word frequencies for glossary terms
  };

  if (files.length === 0) {
    return analysis;
  }

  // Tracking newest modified time
  let maxMtime = 0;
  for (const f of files) {
    if (f.mtime) {
      const mtimeMs = new Date(f.mtime).getTime();
      if (mtimeMs > maxMtime) {
        maxMtime = mtimeMs;
      }
    }
  }
  analysis.stats.lastModified = maxMtime > 0 ? new Date(maxMtime) : new Date();

  // Helper variables for package detection
  let hasPackageJson = false;
  let hasPomXml = false;
  let hasBuildGradle = false;
  let hasRequirementsTxt = false;
  let hasSetupPy = false;
  let hasPyprojectToml = false;
  let hasGoMod = false;

  // Track file counts by language
  const languageCounts = {};

  // First pass: Read manifest files to extract dependencies and define basic project details
  for (const file of files) {
    const filename = path.basename(file.relativePath);
    const content = file.content || '';

    // Calculate lines
    analysis.stats.totalLines += file.lineCount;

    // Track languages
    let lang = 'Other';
    if (['.js', '.jsx'].includes(file.extension)) lang = 'JavaScript';
    else if (['.ts', '.tsx'].includes(file.extension)) lang = 'TypeScript';
    else if (file.extension === '.py') lang = 'Python';
    else if (file.extension === '.go') lang = 'Go';
    else if (file.extension === '.java') lang = 'Java';
    else if (file.extension === '.sol') lang = 'Solidity';
    else if (['.html', '.htm'].includes(file.extension)) lang = 'HTML';
    else if (file.extension === '.css') lang = 'CSS';
    else if (['.yml', '.yaml'].includes(file.extension)) lang = 'YAML';
    else if (file.extension === '.json') lang = 'JSON';
    else if (file.extension === '.md') lang = 'Markdown';
    else if (file.extension === '.sh') lang = 'Shell';
    else if (file.extension === '.tf') lang = 'Terraform';

    languageCounts[lang] = (languageCounts[lang] || 0) + file.lineCount;

    if (filename === 'package.json') {
      hasPackageJson = true;
      try {
        const pkg = JSON.parse(content);
        if (pkg.name && !file.relativePath.includes('/')) {
          analysis.projectName = pkg.name;
        }
        if (pkg.dependencies) {
          Object.assign(analysis.dependencies.runtime, pkg.dependencies);
        }
        if (pkg.devDependencies) {
          Object.assign(analysis.dependencies.dev, pkg.devDependencies);
        }
      } catch (e) {
        // Fallback simple regex
        const nameMatch = content.match(/"name"\s*:\s*"([^"]+)"/);
        if (nameMatch && !file.relativePath.includes('/')) {
          analysis.projectName = nameMatch[1];
        }
      }
    } else if (filename === 'pom.xml') {
      hasPomXml = true;
      const artIdMatch = content.match(/<artifactId>([^<]+)<\/artifactId>/);
      if (artIdMatch && !file.relativePath.includes('/')) {
        analysis.projectName = artIdMatch[1];
      }
      // Simple regex parser for maven dependencies
      const depRegex = /<dependency>([\s\S]*?)<\/dependency>/g;
      let match;
      while ((match = depRegex.exec(content)) !== null) {
        const depBlock = match[1];
        const gMatch = depBlock.match(/<groupId>([^<]+)<\/groupId>/);
        const aMatch = depBlock.match(/<artifactId>([^<]+)<\/artifactId>/);
        const vMatch = depBlock.match(/<version>([^<]+)<\/version>/);
        if (gMatch && aMatch) {
          const depName = `${gMatch[1]}:${aMatch[1]}`;
          analysis.dependencies.runtime[depName] = vMatch ? vMatch[1] : 'latest';
        }
      }
    } else if (filename === 'build.gradle') {
      hasBuildGradle = true;
      // Simple regex for gradle dependencies
      const depRegex = /(?:implementation|api|compile|testImplementation)\s+['"]([^'"]+)['"]/g;
      let match;
      while ((match = depRegex.exec(content)) !== null) {
        const parts = match[1].split(':');
        if (parts.length >= 2) {
          const depName = `${parts[0]}:${parts[1]}`;
          analysis.dependencies.runtime[depName] = parts[2] || 'latest';
        }
      }
    } else if (filename === 'requirements.txt') {
      hasRequirementsTxt = true;
      const lines = content.split('\n');
      for (const line of lines) {
        const clean = line.trim();
        if (clean && !clean.startsWith('#')) {
          // e.g. Flask==2.0.1 or django>=3.0
          const parts = clean.split(/[==|>=|<=|>|<|@|;]/);
          if (parts[0]) {
            analysis.dependencies.runtime[parts[0].trim().toLowerCase()] = (parts[1] || 'latest').trim();
          }
        }
      }
    } else if (filename === 'setup.py') {
      hasSetupPy = true;
      const installRequiresMatch = content.match(/install_requires\s*=\s*\[([\s\S]*?)\]/);
      if (installRequiresMatch) {
        const deps = installRequiresMatch[1].split(',');
        for (const dep of deps) {
          const clean = dep.replace(/['"\s]/g, '');
          if (clean) {
            const parts = clean.split(/[==|>=|<=|>|<]/);
            analysis.dependencies.runtime[parts[0]] = parts[1] || 'latest';
          }
        }
      }
    } else if (filename === 'pyproject.toml') {
      hasPyprojectToml = true;
      // Simple parse for poetry dependencies
      const depBlockMatch = content.match(/\[tool\.poetry\.dependencies\]([\s\S]*?)(?:\n\s*\[|$)/);
      if (depBlockMatch) {
        const lines = depBlockMatch[1].split('\n');
        for (const line of lines) {
          const clean = line.trim();
          if (clean && !clean.startsWith('#') && clean.includes('=')) {
            const parts = clean.split('=');
            const depName = parts[0].replace(/['"\s{}]/g, '');
            if (depName !== 'python') {
              analysis.dependencies.runtime[depName] = parts[1].replace(/['"\s{}]/g, '').trim();
            }
          }
        }
      }
    } else if (filename === 'go.mod') {
      hasGoMod = true;
      const modMatch = content.match(/^module\s+(\S+)/m);
      if (modMatch && !file.relativePath.includes('/')) {
        analysis.projectName = path.basename(modMatch[1]);
      }
      const reqRegex = /^\s*(\S+)\s+(v\S+)/gm;
      let match;
      while ((match = reqRegex.exec(content)) !== null) {
        if (match[1] !== 'require' && match[1] !== 'module') {
          analysis.dependencies.runtime[match[1]] = match[2];
        }
      }
    }
  }

  // Determine Primary Language
  let primaryLang = 'Unknown';
  let maxLines = 0;
  for (const [lang, count] of Object.entries(languageCounts)) {
    if (count > maxLines) {
      maxLines = count;
      primaryLang = lang;
    }
  }
  analysis.stats.languages = languageCounts;
  analysis.stats.primaryLanguage = primaryLang;

  // Stack detection
  const runtimeDeps = analysis.dependencies.runtime;

  // Node.js Stack Detection
  if (hasPackageJson) {
    analysis.stack.push('Node.js');
    if (runtimeDeps['react']) analysis.stack.push('React');
    if (runtimeDeps['next']) analysis.stack.push('Next.js');
    if (runtimeDeps['express']) analysis.stack.push('Express.js');
    if (runtimeDeps['vue']) analysis.stack.push('Vue.js');
    if (runtimeDeps['fastify']) analysis.stack.push('Fastify');
    if (Object.keys(runtimeDeps).some(d => d.startsWith('@solana') || d === 'web3')) {
      analysis.stack.push('Solana/Web3');
    }
    if (Object.keys(runtimeDeps).some(d => d === 'ethers' || d === 'hardhat' || d.startsWith('@nomic'))) {
      analysis.stack.push('Ethereum/Web3');
    }
  }

  // Java Stack Detection
  if (hasPomXml || hasBuildGradle) {
    analysis.stack.push('Java');
    if (hasPomXml) analysis.stack.push('Maven');
    if (hasBuildGradle) analysis.stack.push('Gradle');

    const manifestContents = files
      .filter(f => f.relativePath === 'pom.xml' || f.relativePath === 'build.gradle')
      .map(f => f.content)
      .join(' ');

    if (manifestContents.includes('spring-boot')) analysis.stack.push('Spring Boot');
    if (manifestContents.includes('kafka')) analysis.stack.push('Apache Kafka');
    if (manifestContents.includes('hibernate')) analysis.stack.push('Hibernate ORM');
  }

  // Python Stack Detection
  if (hasRequirementsTxt || hasSetupPy || hasPyprojectToml) {
    analysis.stack.push('Python');
    if (runtimeDeps['django']) analysis.stack.push('Django');
    if (runtimeDeps['flask']) analysis.stack.push('Flask');
    if (runtimeDeps['fastapi']) analysis.stack.push('FastAPI');
    if (runtimeDeps['solana'] || runtimeDeps['web3']) analysis.stack.push('Python Web3');
  }

  // Go Stack Detection
  if (hasGoMod) {
    analysis.stack.push('Go');
    const goModContent = files.find(f => f.relativePath === 'go.mod').content || '';
    if (goModContent.includes('github.com/gin-gonic/gin')) analysis.stack.push('Gin');
    if (goModContent.includes('github.com/labstack/echo')) analysis.stack.push('Echo');
    if (goModContent.includes('github.com/gofiber/fiber')) analysis.stack.push('Fiber');
  }

  // DevOps Stack Detection
  let hasDocker = false;
  let hasK8s = false;
  let hasGithubActions = false;
  let hasTerraform = false;
  let hasJenkins = false;
  let hasCircleCI = false;

  for (const file of files) {
    const filename = path.basename(file.relativePath);
    const content = file.content || '';

    if (filename.toLowerCase() === 'dockerfile') hasDocker = true;
    if (filename.startsWith('docker-compose')) hasDocker = true;
    if (file.relativePath.startsWith('.github/workflows/')) hasGithubActions = true;
    if (file.relativePath.includes('kubernetes/') || file.relativePath.includes('k8s/') || (file.extension === '.yaml' && content.includes('kind: Deployment'))) {
      hasK8s = true;
    }
    if (file.extension === '.tf') hasTerraform = true;
    if (filename === 'Jenkinsfile') hasJenkins = true;
    if (file.relativePath.startsWith('.circleci/')) hasCircleCI = true;
  }

  if (hasDocker) analysis.stack.push('Docker');
  if (hasK8s) analysis.stack.push('Kubernetes');
  if (hasGithubActions) analysis.stack.push('GitHub Actions');
  if (hasTerraform) analysis.stack.push('Terraform');
  if (hasJenkins) analysis.stack.push('Jenkins CI');
  if (hasCircleCI) analysis.stack.push('CircleCI');

  // Fallback to primary language if no stack detected
  if (analysis.stack.length === 0 && primaryLang !== 'Unknown') {
    analysis.stack.push(primaryLang);
  }

  // Second pass: File classification, exports, imports, and description generation
  for (const file of files) {
    const relativePath = file.relativePath;
    const filename = path.basename(relativePath);
    const lowercasePath = relativePath.toLowerCase();
    const content = file.content || '';

    // File classification
    let fileType = 'Source Code';
    const checkPath = '/' + lowercasePath;
    if (checkPath.includes('/routes') || checkPath.includes('/controllers') || checkPath.includes('/api') || checkPath.includes('/handlers')) {
      fileType = 'API Route / Controller';
    } else if (checkPath.includes('/components') || checkPath.includes('/views') || checkPath.includes('/pages') || checkPath.includes('/screens')) {
      fileType = 'UI Component / Page';
    } else if (checkPath.includes('/models') || checkPath.includes('/entities') || checkPath.includes('/schemas') || checkPath.includes('/domain')) {
      fileType = 'Data Model / Schema';
    } else if (checkPath.includes('/services') || checkPath.includes('/lib') || checkPath.includes('/utils') || checkPath.includes('/helpers') || checkPath.includes('/pkg')) {
      fileType = 'Service / Utility';
    } else if (checkPath.includes('/config') || checkPath.includes('/settings') || checkPath.includes('/conf')) {
      fileType = 'Configuration';
      analysis.stats.configFilesCount++;
    } else if (checkPath.includes('/middleware')) {
      fileType = 'Middleware';
    } else if (checkPath.includes('/migrations') || checkPath.includes('/db') || checkPath.includes('/database')) {
      fileType = 'Database / Migration';
    } else if (checkPath.includes('/test') || checkPath.includes('/tests') || checkPath.includes('/spec') || filename.includes('.test.') || filename.includes('.spec.') || filename.endsWith('Test.java')) {
      fileType = 'Test';
      analysis.stats.testFilesCount++;
    } else if (filename.toLowerCase() === 'dockerfile' || filename.startsWith('docker-compose') || (checkPath.includes('.github/workflows/'))) {
      fileType = 'DevOps Config';
      analysis.stats.configFilesCount++;
    } else if (checkPath.includes('/contracts') || file.extension === '.sol') {
      fileType = 'Smart Contract';
    } else if (checkPath.includes('/scripts')) {
      fileType = 'Script';
    } else if (['go.mod', 'pom.xml', 'package.json', 'requirements.txt', 'setup.py', 'pyproject.toml', 'cargo.toml'].includes(filename.toLowerCase())) {
      fileType = 'Project Manifest';
      analysis.stats.configFilesCount++;
    } else if (file.extension === '.md') {
      fileType = 'Documentation';
    }

    // Exports, Imports, Classes, Functions, and Env variables detection
    const exports = [];
    const imports = [];

    // Parse JS / TS / Go / Python / Java specific imports/exports
    if (['.js', '.jsx', '.ts', '.tsx'].includes(file.extension)) {
      // Classes
      const classRegex = /(?:export\s+)?class\s+(\w+)/g;
      let m;
      while ((m = classRegex.exec(content)) !== null) {
        exports.push(`class ${m[1]}`);
        analysis.classes.push({ name: m[1], file: relativePath, methods: [] });
      }

      // Exported functions
      const funcRegex = /export\s+(?:async\s+)?function\s+(\w+)/g;
      while ((m = funcRegex.exec(content)) !== null) {
        exports.push(m[1]);
        analysis.functions.push({ name: m[1], file: relativePath, refsCount: 0 });
      }

      const constFuncRegex = /export\s+const\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
      while ((m = constFuncRegex.exec(content)) !== null) {
        exports.push(m[1]);
        analysis.functions.push({ name: m[1], file: relativePath, refsCount: 0 });
      }

      const moduleExportsRegex = /module\.exports\s*=\s*(?:{[\s\S]*?}|(\w+))/g;
      while ((m = moduleExportsRegex.exec(content)) !== null) {
        if (m[1]) {
          exports.push(m[1]);
        } else {
          // Object exports
          const innerExports = m[0].match(/(\w+)\s*(?:,|\})/g);
          if (innerExports) {
            for (const ie of innerExports) {
              const cleaned = ie.replace(/[^a-zA-Z0-9_]/g, '');
              if (cleaned) exports.push(cleaned);
            }
          }
        }
      }

      // Imports
      const importRegex = /import\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]/g;
      while ((m = importRegex.exec(content)) !== null) {
        imports.push(m[1]);
      }
      const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
      while ((m = requireRegex.exec(content)) !== null) {
        imports.push(m[1]);
      }

      // Env vars
      const envRegex = /process\.env\.([a-zA-Z0-9_]+)/g;
      while ((m = envRegex.exec(content)) !== null) {
        analysis.envVars.push({ name: m[1], file: relativePath });
      }

      // Express routes
      const expressRouteRegex = /app\.(get|post|put|delete|patch|use)\s*\(\s*['"]([^'"]+)['"]/g;
      while ((m = expressRouteRegex.exec(content)) !== null) {
        analysis.routes.push({ method: m[1].toUpperCase(), path: m[2], file: relativePath });
      }
      const routerRouteRegex = /router\.(get|post|put|delete|patch|use)\s*\(\s*['"]([^'"]+)['"]/g;
      while ((m = routerRouteRegex.exec(content)) !== null) {
        analysis.routes.push({ method: m[1].toUpperCase(), path: m[2], file: relativePath });
      }

      // Mongoose DB Schema
      if (content.includes('Schema') && content.includes('mongoose')) {
        const schemaMatch = content.match(/const\s+(\w+Schema)\s*=\s*new\s+(?:mongoose\.)?Schema\s*\(\s*({[\s\S]*?})\s*\)/);
        if (schemaMatch) {
          const fields = Object.keys(evalSchemaFields(schemaMatch[2]));
          analysis.dbModels.push({ name: schemaMatch[1], fields, file: relativePath });
        }
      }
    } else if (file.extension === '.py') {
      // Classes
      const classRegex = /^class\s+(\w+)/gm;
      let m;
      while ((m = classRegex.exec(content)) !== null) {
        exports.push(`class ${m[1]}`);
        analysis.classes.push({ name: m[1], file: relativePath, methods: [] });
      }

      // Functions
      const defRegex = /^def\s+(\w+)/gm;
      while ((m = defRegex.exec(content)) !== null) {
        exports.push(m[1]);
        analysis.functions.push({ name: m[1], file: relativePath, refsCount: 0 });
      }

      // Imports
      const pyImportRegex = /^\s*(?:import|from)\s+(\w+)/gm;
      while ((m = pyImportRegex.exec(content)) !== null) {
        imports.push(m[1]);
      }

      // Env vars
      const envRegex = /os\.environ\.get\(['"]([^'"]+)['"]\)|os\.environ\[['"]([^'"]+)['"]\]/g;
      while ((m = envRegex.exec(content)) !== null) {
        const envName = m[1] || m[2];
        if (envName) analysis.envVars.push({ name: envName, file: relativePath });
      }

      // FastAPI / Flask routes
      const pyRouteRegex = /@\w+\.(get|post|put|delete|route)\s*\(\s*['"]([^'"]+)['"]/g;
      while ((m = pyRouteRegex.exec(content)) !== null) {
        analysis.routes.push({ method: m[1].toUpperCase(), path: m[2], file: relativePath });
      }
    } else if (file.extension === '.go') {
      // Functions
      const goFuncRegex = /^func\s+(?:\([^)]*\)\s*)?(\w+)\s*\(/gm;
      let m;
      while ((m = goFuncRegex.exec(content)) !== null) {
        // Go capital letters are exported
        if (m[1][0] === m[1][0].toUpperCase()) {
          exports.push(m[1]);
          analysis.functions.push({ name: m[1], file: relativePath, refsCount: 0 });
        }
      }

      // Structs
      const goStructRegex = /^type\s+(\w+)\s+struct/gm;
      while ((m = goStructRegex.exec(content)) !== null) {
        if (m[1][0] === m[1][0].toUpperCase()) {
          exports.push(`struct ${m[1]}`);
          analysis.classes.push({ name: m[1], file: relativePath, methods: [] });
        }
      }

      // Imports (simple search)
      const goImportBlock = content.match(/import\s*\(\s*([\s\S]*?)\s*\)/);
      if (goImportBlock) {
        const impLines = goImportBlock[1].split('\n');
        for (const il of impLines) {
          const m = il.match(/"([^"]+)"/);
          if (m) imports.push(m[1]);
        }
      } else {
        const singleImport = content.match(/import\s+"([^"]+)"/);
        if (singleImport) imports.push(singleImport[1]);
      }

      // Env vars
      const envRegex = /os\.Getenv\(['"]([^'"]+)['"]\)/g;
      while ((m = envRegex.exec(content)) !== null) {
        analysis.envVars.push({ name: m[1], file: relativePath });
      }

      // Routes
      const goRouteRegex = /\.(GET|POST|PUT|DELETE|PATCH|Handle)\s*\(\s*['"]([^'"]+)['"]/g;
      while ((m = goRouteRegex.exec(content)) !== null) {
        analysis.routes.push({ method: m[1].toUpperCase(), path: m[2], file: relativePath });
      }
    } else if (file.extension === '.java') {
      // Classes
      const classRegex = /(?:public|protected|private)?\s*(?:static\s+)?class\s+(\w+)/g;
      let m;
      while ((m = classRegex.exec(content)) !== null) {
        exports.push(`class ${m[1]}`);
        analysis.classes.push({ name: m[1], file: relativePath, methods: [] });
      }

      // Spring annotations mapping
      const springRouteRegex = /@(Get|Post|Put|Delete|Patch)Mapping\s*\(\s*(?:value\s*=\s*)?['"]([^'"]+)['"]/g;
      while ((m = springRouteRegex.exec(content)) !== null) {
        analysis.routes.push({ method: m[1].toUpperCase(), path: m[2], file: relativePath });
      }

      // Env vars
      const envRegex = /System\.getenv\(['"]([^'"]+)['"]\)/g;
      while ((m = envRegex.exec(content)) !== null) {
        analysis.envVars.push({ name: m[1], file: relativePath });
      }
    }

    // Generate description
    let description = '';
    const fileFolder = path.dirname(relativePath).replace(/\\/g, '/');
    if (exports.length > 0) {
      const displayExports = exports.slice(0, 4).join(', ') + (exports.length > 4 ? ` (+${exports.length - 4} more)` : '');
      description = `Exports: ${displayExports}. Located in ${fileFolder}.`;
    } else {
      description = `Configuration/utility file in ${fileFolder}.`;
    }

    if (fileType === 'Project Manifest') {
      description = `Project package/dependency manifest file: ${filename}.`;
    } else if (fileType === 'Documentation') {
      description = `Markdown documentation file: ${filename}.`;
    }

    analysis.files.push({
      path: file.path,
      relativePath,
      filename,
      extension: file.extension,
      sizeBytes: file.sizeBytes,
      lineCount: file.lineCount,
      fileType,
      exports,
      imports,
      description
    });

    // Populate glossary word terms (3+ occurrences)
    // We count tokens in file names, folder names, function names, class names
    const folderParts = fileFolder.split('/');
    const fileBase = path.basename(filename, file.extension);

    const tokensToCount = [
      ...folderParts,
      fileBase,
      ...exports.map(e => e.replace(/^(class|struct)\s+/, ''))
    ];

    for (const token of tokensToCount) {
      if (token && token.length > 2 && !/^\d+$/.test(token)) {
        const key = token.toLowerCase();
        if (!analysis.terms[key]) {
          analysis.terms[key] = { word: token, count: 0, type: 'Domain Term', location: relativePath };
        }
        analysis.terms[key].count++;
        // Keep location updated
        analysis.terms[key].location = relativePath;
      }
    }
  }

  // Refine Terms (filter only items with count >= 3)
  const filteredTerms = {};
  for (const [key, term] of Object.entries(analysis.terms)) {
    if (term.count >= 3 && !['src', 'src/utils', 'test', 'utils', 'lib', 'main', 'index', 'app', 'config', 'tests', 'fixtures'].includes(key)) {
      filteredTerms[key] = term;
    }
  }
  analysis.terms = filteredTerms;

  // Track function reference count (fake or basic references check)
  for (const f of analysis.functions) {
    const escapedName = f.name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const searchRegex = new RegExp(`\\b${escapedName}\\b`, 'g');
    for (const file of files) {
      if (file.relativePath !== f.file && file.content) {
        const occurrences = (file.content.match(searchRegex) || []).length;
        f.refsCount += occurrences;
      }
    }
  }

  // Sort functions by references descending
  analysis.functions.sort((a, b) => b.refsCount - a.refsCount);

  return analysis;
}

/**
 * Attempts a safe schema parser for simple JavaScript/Mongoose definitions.
 */
function evalSchemaFields(schemaString) {
  try {
    // Basic extraction
    const fields = {};
    const regex = /(\w+)\s*:\s*({[\s\S]*?}|[^,]+)/g;
    let m;
    while ((m = regex.exec(schemaString)) !== null) {
      fields[m[1]] = m[2].trim();
    }
    return fields;
  } catch (e) {
    return {};
  }
}

module.exports = {
  analyze
};
