const scannerTest = require('./scanner.test');
const analyzerTest = require('./analyzer.test');

try {
  console.log('--- Starting codebrief Test Suite ---\n');
  scannerTest.runTests();
  console.log('');
  analyzerTest.runTests();
  console.log('\n--- All Tests Passed Successfully! ---');
  process.exit(0);
} catch (error) {
  console.error('\n❌ Test Suite Failed:');
  console.error(error);
  process.exit(1);
}
