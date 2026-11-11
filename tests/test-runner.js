const tests = [];

export function test(name, fn) {
  tests.push({ name, fn });
}

export function assert(condition, message = "Assertion failed") {
  if (!condition) throw new Error(message);
}

export function assertEqual(actual, expected, message = "Values differ") {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`${message}\n  expected: ${expectedJson}\n  actual:   ${actualJson}`);
  }
}

export function assertThrows(fn, message = "Expected function to throw") {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error(message);
}

export function runTests(log) {
  const failures = tests.filter(({ name, fn }) => !runSingleTest({ name, fn, log }));
  log(`\n${tests.length - failures.length} passed, ${failures.length} failed`);
  return failures.length;
}

function runSingleTest({ name, fn, log }) {
  try {
    fn();
    log(`✓ ${name}`);
    return true;
  } catch (error) {
    log(`✗ ${name}\n  ${error.message}`);
    return false;
  }
}
