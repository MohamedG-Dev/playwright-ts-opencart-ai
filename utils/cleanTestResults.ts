import { lstat, mkdir, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';

const resultDirectories = [
    'test-results',
    'reports',
    'custom-report',
    'allure-results'
];

async function deleteFiles(directory: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            await deleteFiles(entryPath);
        } else if (entry.isFile() && entry.name !== '.gitkeep') {
            await unlink(entryPath);
        }
    }
}

export default async function cleanTestResults(): Promise<void> {
    const projectRoot = path.resolve(__dirname, '..');

    for (const relativeDirectory of resultDirectories) {
        const targetDirectory = path.resolve(projectRoot, relativeDirectory);

        if (!targetDirectory.startsWith(`${projectRoot}${path.sep}`)) {
            throw new Error(`Refusing to clean a path outside the project: ${targetDirectory}`);
        }

        await mkdir(targetDirectory, { recursive: true });
        const targetStats = await lstat(targetDirectory);

        if (!targetStats.isDirectory() || targetStats.isSymbolicLink()) {
            throw new Error(`Refusing to clean a non-directory result path: ${targetDirectory}`);
        }

        await deleteFiles(targetDirectory);
    }
}
