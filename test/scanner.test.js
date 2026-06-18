const assert = require('assert');
const path = require('path');
const { scan } = require('../src/scanner');

function runTests() {
  console.log('Running Scanner Tests...');
  const expressAppPath = path.resolve(__dirname, 'fixtures/sample-express-app');

  // Test 1: Scan files in sample-express-app
  const files = scan(expressAppPath);
  
  assert.ok(files.length > 0, 'Should find files in sample-express-app');

  const filenames = files.map(f => path.basename(f.relativePath));
  assert.ok(filenames.includes('package.json'), 'Should scan package.json');
  assert.ok(filenames.includes('server.js'), 'Should scan server.js');
  assert.ok(filenames.includes('users.js'), 'Should scan users.js');
  assert.ok(filenames.includes('User.js'), 'Should scan User.js');

  // Check that no files matching ignores exist (e.g. node_modules)
  const paths = files.map(f => f.relativePath);
  assert.ok(!paths.some(p => p.includes('node_modules')), 'Should not contain node_modules');

  // Test 2: Custom exclude option
  const excludedFiles = scan(expressAppPath, { exclude: 'routes/' });
  const excludedNames = excludedFiles.map(f => path.basename(f.relativePath));
  assert.ok(!excludedNames.includes('users.js'), 'Should exclude routes/ folder files');
  assert.ok(excludedNames.includes('server.js'), 'Should keep other files');

  console.log('✓ Scanner Tests Passed!');
}

module.exports = { runTests };
