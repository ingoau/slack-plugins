import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientInfo } from './client.ts';

const plugin = (
  id: string,
  running: boolean,
  startError: string | null = null,
  runtimeError: string | null = null,
) => ({
  id,
  running,
  startError,
  runtimeError,
});

test('describes the client and its plugins', () => {
  const manager = {
    bridge: { loaderVersion: '2.0.400' },
    info: () => [
      plugin('Errata', true),
      plugin('Off', false),
      plugin('Broken', false, 'no such component'),
      plugin('Flaky', true, null, 'x is undefined'),
    ],
  };
  assert.deepEqual(clientInfo('electron', manager, { buildNumber: '141833', versionHash: '8b1c670' }), {
    client: 'Slick 2.0.400',
    loader: 'electron',
    slackBuild: '141833',
    slackCommit: '8b1c670',
    plugins: ['Errata', 'Flaky'],
    pluginErrors: { Broken: 'no such component', Flaky: 'x is undefined' },
  });
});

test('still works when Slick or Slack stop saying which version they are', () => {
  assert.equal(clientInfo('extension', {}, {}).client, 'Slick');
  assert.deepEqual(clientInfo('extension', {}, {}).plugins, []);
});
