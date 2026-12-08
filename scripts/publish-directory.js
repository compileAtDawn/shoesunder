import { cp, mkdtemp, rename, rm } from 'node:fs/promises';
import { withFileLock } from './with-file-lock.js';

export async function publishDirectory(source, destination) {
  const stage = await mkdtemp(destination + '.stage-');
  try {
    await cp(source, stage, { recursive: true });
    await withFileLock(destination, async () => {
      const previous = destination + '.previous';
      let hadPrevious = false;
      try {
        await rename(destination, previous);
        hadPrevious = true;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      try {
        await rename(stage, destination);
      } catch (error) {
        if (hadPrevious) await rename(previous, destination);
        throw error;
      }
      if (hadPrevious) await rm(previous, { recursive: true });
    });
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
