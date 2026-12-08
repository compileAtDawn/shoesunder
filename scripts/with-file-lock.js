import { mkdir, rmdir } from 'node:fs/promises';

// Create the lock beside the protected file so all processes on the same
// filesystem see it. Only its owner removes it, after the operation settles.
export async function withFileLock(target, operation) {
  const lock = target + '.lock';
  try {
    await mkdir(lock);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw Object.assign(new Error('Another writer holds the lock. Retry after it finishes.'), { code: 'EBUSY' });
  }
  try {
    return await operation();
  } finally {
    await rmdir(lock);
  }
}
