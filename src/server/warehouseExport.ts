import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'dist-server', 'data', '.git']);
const EXCLUDED_FILES = new Set(['.env', '.env.local', '.env.production', 'package-lock.json']);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipInputEntry {
  archivePath: string;
  data: Buffer;
}

async function collectWarehouseFiles(rootDir: string, currentDir: string, entries: ZipInputEntry[]): Promise<void> {
  const dirItems = await fs.readdir(currentDir, { withFileTypes: true });
  for (const item of dirItems) {
    if (item.isSymbolicLink()) continue;
    const fullPath = path.join(currentDir, item.name);
    if (item.isDirectory()) {
      if (EXCLUDED_DIRS.has(item.name)) continue;
      await collectWarehouseFiles(rootDir, fullPath, entries);
      continue;
    }
    if (!item.isFile()) continue;
    if (EXCLUDED_FILES.has(item.name) || item.name.endsWith('.log') || item.name.startsWith('.env.') && item.name !== '.env.example') {
      continue;
    }

    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
    if (!relPath || relPath.startsWith('..')) continue;
    const data = await fs.readFile(fullPath);
    entries.push({ archivePath: `shorts-media-warehouse/${relPath}`, data });
  }
}

export function buildZipArchive(entries: ZipInputEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.archivePath, 'utf-8');
    const raw = entry.data;
    const compressed = zlib.deflateRawSync(raw);
    const checksum = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

export async function createWarehouseZipBuffer(): Promise<{ buffer: Buffer; fileCount: number }> {
  const warehouseDir = path.resolve(process.cwd(), 'shorts-media-warehouse');
  const entries: ZipInputEntry[] = [];
  await collectWarehouseFiles(warehouseDir, warehouseDir, entries);
  entries.sort((a, b) => a.archivePath.localeCompare(b.archivePath));
  const buffer = buildZipArchive(entries);
  return { buffer, fileCount: entries.length };
}
