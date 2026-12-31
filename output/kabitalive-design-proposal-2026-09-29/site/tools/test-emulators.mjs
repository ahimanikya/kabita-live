// Keep Java's WebChannel listener on the same IPv4 stack as firebase.json.
// Isolate the CLI's update state from the developer's signed-in profile.
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const config = mkdtempSync(join(tmpdir(), 'kabita-rules-'));
try {
  const env = {...process.env, XDG_CONFIG_HOME: config,
    JAVA_TOOL_OPTIONS: [process.env.JAVA_TOOL_OPTIONS, '-Djava.net.preferIPv4Stack=true'].filter(Boolean).join(' ')};
  const result = spawnSync('firebase', ['emulators:exec', ...process.argv.slice(2)], {env, stdio:'inherit'});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(config, {recursive:true, force:true});
}
