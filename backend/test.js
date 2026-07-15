// Minimal smoke test — checks that server.js and db.js at least parse and
// export what's expected. This is intentionally simple: it lets the Jenkins
// "Run Tests" stage be real (it fails the build if the code is broken)
// without requiring a full test framework for a first DevOps project.

const path = require('path');

function check(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${message}`);
}

try {
  require.resolve(path.join(__dirname, 'server.js'));
  check(true, 'server.js exists and is resolvable');

  const dbModule = require(path.join(__dirname, 'db.js'));
  check(typeof dbModule.pool === 'object', 'db.js exports a pool object');
  check(typeof dbModule.waitForDb === 'function', 'db.js exports waitForDb function');

  console.log('\nAll smoke tests passed.');
  process.exit(0);
} catch (err) {
  console.error('❌ Test run crashed:', err.message);
  process.exit(1);
}
