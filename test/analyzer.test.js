const assert = require('assert');
const path = require('path');
const { scan } = require('../src/scanner');
const { analyze } = require('../src/analyzer');

function runTests() {
  console.log('Running Analyzer Tests...');

  // Test 1: Analyze sample-express-app
  const expressPath = path.resolve(__dirname, 'fixtures/sample-express-app');
  const expressFiles = scan(expressPath);
  const expressAnalysis = analyze(expressFiles, 'sample-express-app');

  assert.ok(expressAnalysis.stack.includes('Node.js'), 'Should detect Node.js stack');
  assert.ok(expressAnalysis.stack.includes('Express.js'), 'Should detect Express.js stack');
  
  // Verify classification
  const userRoute = expressAnalysis.files.find(f => f.filename === 'users.js');
  assert.strictEqual(userRoute.fileType, 'API Route / Controller', 'users.js should be classified as API Route / Controller');

  const userModel = expressAnalysis.files.find(f => f.filename === 'User.js');
  assert.strictEqual(userModel.fileType, 'Data Model / Schema', 'User.js should be classified as Data Model / Schema');

  // Verify env vars
  const envNames = expressAnalysis.envVars.map(e => e.name);
  assert.ok(envNames.includes('PORT'), 'Should extract PORT env variable');
  assert.ok(envNames.includes('MONGO_URI'), 'Should extract MONGO_URI env variable');

  // Verify exports
  const serverJs = expressAnalysis.files.find(f => f.filename === 'server.js');
  assert.ok(serverJs.exports.includes('startServer'), 'Should extract startServer function export');

  // Test 2: Analyze sample-spring-boot
  const springPath = path.resolve(__dirname, 'fixtures/sample-spring-boot');
  const springFiles = scan(springPath);
  const springAnalysis = analyze(springFiles, 'sample-spring-boot');

  assert.ok(springAnalysis.stack.includes('Java'), 'Should detect Java stack');
  assert.ok(springAnalysis.stack.includes('Maven'), 'Should detect Maven build tool');
  assert.ok(springAnalysis.stack.includes('Spring Boot'), 'Should detect Spring Boot');
  assert.ok(springAnalysis.stack.includes('Apache Kafka'), 'Should detect Kafka integration');

  const springEnvNames = springAnalysis.envVars.map(e => e.name);
  assert.ok(springEnvNames.includes('DB_PASSWORD'), 'Should extract DB_PASSWORD env variable');

  // Test 3: Analyze sample-nextjs-app
  const nextPath = path.resolve(__dirname, 'fixtures/sample-nextjs-app');
  const nextFiles = scan(nextPath);
  const nextAnalysis = analyze(nextFiles, 'sample-nextjs-app');

  assert.ok(nextAnalysis.stack.includes('Node.js'), 'Should detect Node.js stack');
  assert.ok(nextAnalysis.stack.includes('React'), 'Should detect React UI stack');
  assert.ok(nextAnalysis.stack.includes('Next.js'), 'Should detect Next.js stack');

  console.log('✓ Analyzer Tests Passed!');
}

module.exports = { runTests };
