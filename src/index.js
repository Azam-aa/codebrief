const fs = require('fs');
const path = require('path');
const { scan } = require('./scanner');
const { analyze } = require('./analyzer');

// Load generators
const readmeGen = require('./generators/readme');
const archGen = require('./generators/architecture');
const filesGen = require('./generators/files');
const depsGen = require('./generators/dependencies');
const setupGen = require('./generators/setup');
const glossGen = require('./generators/glossary');

/**
 * Main orchestrator of the codebrief process.
 * @param {object} options - CLI configurations.
 * @param {string} [options.only] - Generate a specific file only.
 * @param {string} [options.output] - Custom output folder path.
 * @param {string} [options.exclude] - Custom pattern to exclude.
 * @param {string} [options.targetDir] - Root directory to scan.
 */
function run(options = {}) {
  const startTime = Date.now();
  const targetDir = options.targetDir || process.cwd();
  const outputDirName = options.output || 'codebase-info';
  const outputDir = path.isAbsolute(outputDirName) ? outputDirName : path.resolve(targetDir, outputDirName);

  const rootName = path.basename(path.resolve(targetDir));

  // 1. Scanning project files
  process.stdout.write('🔍 Scanning project files...          ');
  const files = scan(targetDir, { exclude: options.exclude });
  console.log(`✓ ${files.length} files found`);

  // 2. Stack detection
  process.stdout.write('🧠 Detecting tech stack...            ');
  const analysis = analyze(files, rootName);
  const stackName = analysis.stack.length > 0 ? analysis.stack.join(' + ') : 'General Stack';
  console.log(`✓ ${stackName}`);

  // 3. Analysing files
  process.stdout.write('📊 Analysing files...                 ');
  console.log(`✓ ${files.length}/${files.length}`);

  // Ensure output directory exists
  try {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
  } catch (err) {
    console.error(`❌ Failed to create output directory: ${outputDir}`);
    process.exit(1);
  }

  // 4. Document Generations Config
  const generators = [
    {
      key: 'readme',
      filename: 'README.md',
      emoji: '📄',
      gen: readmeGen.generate
    },
    {
      key: 'architecture',
      filename: 'ARCHITECTURE.md',
      emoji: '🏗️ ',
      gen: archGen.generate
    },
    {
      key: 'files',
      filename: 'FILES.md',
      emoji: '📁',
      gen: filesGen.generate
    },
    {
      key: 'dependencies',
      filename: 'DEPENDENCIES.md',
      emoji: '📦',
      gen: depsGen.generate
    },
    {
      key: 'setup',
      filename: 'SETUP.md',
      emoji: '⚙️ ',
      gen: setupGen.generate
    },
    {
      key: 'glossary',
      filename: 'GLOSSARY.md',
      emoji: '📖',
      gen: glossGen.generate
    }
  ];

  let generatedCount = 0;

  for (const item of generators) {
    // Check if --only option filters out this generator
    if (options.only && options.only.toLowerCase() !== item.key) {
      continue;
    }

    process.stdout.write(`${item.emoji} Generating ${item.filename.padEnd(20)}...     `);
    
    try {
      const content = item.gen(analysis);
      fs.writeFileSync(path.join(outputDir, item.filename), content, 'utf8');
      console.log('✓ done');
      generatedCount++;
    } catch (err) {
      console.log('❌ failed');
      console.error(err);
    }
  }

  const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1);
  const displayOutputDir = './' + path.relative(process.cwd(), outputDir).replace(/\\/g, '/');

  console.log('\n✅ codebrief complete!');
  console.log(`📂 Output: ${displayOutputDir}/ (${generatedCount} files generated in ${elapsedSeconds}s)`);
}

module.exports = {
  run
};
