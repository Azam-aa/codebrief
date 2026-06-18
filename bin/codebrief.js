#!/usr/bin/env node

const path = require('path');
const { run } = require('../src/index');
const packageJson = require('../package.json');

const args = process.argv.slice(2);

function printHelp() {
  console.log(`
codebrief - Offline-first Codebase Documentation Generator

Usage:
  npx codebrief [options]
  codebrief [options]

Options:
  --only [doc]       Generate only a specific documentation file:
                     readme, architecture, files, dependencies, setup, glossary
  --output [dir]     Specify a custom output folder (default: codebase-info)
  --exclude [pat]    Custom file path pattern to exclude from scanner
  --version, -v      Show version number
  --help, -h         Show help instructions
`);
}

function printVersion() {
  console.log(`codebrief v${packageJson.version}`);
}

// Simple manual option parsing to avoid external dependencies
const options = {
  only: null,
  output: null,
  exclude: null
};

for (let i = 0; i < args.length; i++) {
  const arg = args[i];

  if (arg === '--help' || arg === '-h') {
    printHelp();
    process.exit(0);
  }

  if (arg === '--version' || arg === '-v') {
    printVersion();
    process.exit(0);
  }

  if (arg === '--only') {
    const val = args[i + 1];
    const allowed = ['readme', 'architecture', 'files', 'dependencies', 'setup', 'glossary'];
    if (!val || !allowed.includes(val.toLowerCase())) {
      console.error(`❌ Error: --only requires one of: ${allowed.join(', ')}`);
      process.exit(1);
    }
    options.only = val.toLowerCase();
    i++;
  } else if (arg === '--output' || arg === '-o') {
    const val = args[i + 1];
    if (!val || val.startsWith('-')) {
      console.error('❌ Error: --output requires a valid folder path');
      process.exit(1);
    }
    options.output = val;
    i++;
  } else if (arg === '--exclude' || arg === '-e') {
    const val = args[i + 1];
    if (!val || val.startsWith('-')) {
      console.error('❌ Error: --exclude requires a pattern string');
      process.exit(1);
    }
    options.exclude = val;
    i++;
  } else {
    console.error(`❌ Error: Unknown argument '${arg}'`);
    printHelp();
    process.exit(1);
  }
}

try {
  run(options);
} catch (err) {
  console.error('❌ Fatal error running codebrief:');
  console.error(err);
  process.exit(1);
}
