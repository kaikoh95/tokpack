import assert from 'node:assert';
import { execSync } from 'node:child_process';

console.log('Testing tokpack...\n');

// Test 1: Help flag
const help = execSync('node bin/tokpack.js --help', { encoding: 'utf8' });
assert(help.includes('tokpack'), 'Help should show tokpack');
assert(help.includes('--budget'), 'Help should mention budget');
console.log('✅ Test 1: Help output works');

// Test 2: Pack current directory
const output = execSync('node bin/tokpack.js . --budget 500', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
assert(output.includes('README.md'), 'Should include README');
console.log('✅ Test 2: Directory packing works');

// Test 3: Token budget respected
const stderr = execSync('node bin/tokpack.js . --budget 100 2>&1', { encoding: 'utf8' });
assert(stderr.includes('tokpack:'), 'Should show stats');
console.log('✅ Test 3: Budget stats shown');

console.log('\n✅ All tests passed!');
