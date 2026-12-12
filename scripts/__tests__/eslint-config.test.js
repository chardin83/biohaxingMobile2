const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const cli = path.join(path.dirname(require.resolve('eslint/package.json')), 'bin/eslint.js');

test('reports invalid TSX and accepts a valid component', () => {
  const dir = fs.mkdtempSync(path.join(__dirname, 'eslint-fixture-'));
  const invalidFile = path.join(dir, 'invalid.tsx');
  const validFile = path.join(dir, 'valid.tsx');
  try {
    fs.writeFileSync(
      invalidFile,
      `import { useState } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native';
export function Example({ ok }: { ok: boolean }) {
  const unused = 1;
  if (ok) { useState(0); }
  return <View>/* hi */<Text /></View>;
}
`
    );
    fs.writeFileSync(
      validFile,
      `import { View } from 'react-native';

export function Example() { return <View />; }
`
    );
    const result = spawnSync(process.execPath, [cli, '--no-cache', '--format', 'json', invalidFile, validFile], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(result.error).toBeUndefined();
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    const [invalid, valid] = JSON.parse(result.stdout);
    expect(invalid.messages.map(message => message.ruleId)).toEqual(
      expect.arrayContaining(['@typescript-eslint/no-unused-vars', 'import-x/no-duplicates', 'react-hooks/rules-of-hooks', 'react-jsx/no-comment-textnodes'])
    );
    expect(valid.messages).toEqual([]);
  } finally {
    if (fs.existsSync(invalidFile)) fs.unlinkSync(invalidFile);
    if (fs.existsSync(validFile)) fs.unlinkSync(validFile);
    fs.rmdirSync(dir);
  }
}, 60000);
