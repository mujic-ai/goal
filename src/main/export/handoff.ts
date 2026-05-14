import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ExportHandoffOutput } from '../../shared/types/export'
import {
  generateAcceptanceChecklist,
  generateGraphDocument,
  generateImplementationContract,
} from '../doc'
import { getMainDatabase, getRepositories } from '../db/bootstrap'
import { runPreflight } from '../preflight'

interface ZipEntry {
  data: Buffer
  name: string
}

export function exportHandoffZip(projectId: string): ExportHandoffOutput {
  const report = runPreflight(projectId)
  if (!report.passed) {
    throw new Error('Preflight blockers remain; export is disabled.')
  }

  const contract = generateImplementationContract(projectId).row
  const graph = generateGraphDocument(projectId).row
  const acceptance = generateAcceptanceChecklist(projectId).row
  const project = getRepositories().projects.get(projectId)
  if (!project) {
    throw new Error(`Project not found: ${projectId}`)
  }

  const generatedAt = new Date().toISOString()
  const docs = [contract, graph, acceptance].map((row) => ({
    data: Buffer.from(String(row.content), 'utf8'),
    name: String(row.filename),
  }))
  const entries = [
    ...docs,
    {
      name: 'manifest.json',
      data: Buffer.from(
        JSON.stringify(
          {
            docs: docs.map((entry) => entry.name),
            generatedAt,
            preflight: report.items.map((item) => ({
              id: item.id,
              passed: item.passed,
              passed_n: item.passed_n,
              total: item.total,
            })),
            project,
            schema: 'atlas-handoff.v1',
          },
          null,
          2,
        ),
        'utf8',
      ),
    },
  ]

  const exportDir = join(dirname(getMainDatabase().path), 'exports', projectId)
  mkdirSync(exportDir, { recursive: true })
  const filename = `handoff-${timestampForFile(generatedAt)}.zip`
  const path = join(exportDir, filename)
  writeZip(path, entries)

  return {
    entries: entries.map((entry) => entry.name),
    filename,
    path,
    size: statSync(path).size,
  }
}

function writeZip(path: string, entries: ZipEntry[]): void {
  const now = new Date()
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const crc = crc32(entry.data)
    const local = localHeader(name, entry.data, crc, now)
    localParts.push(local, name, entry.data)
    centralParts.push(centralHeader(name, entry.data, crc, offset, now))
    offset += local.length + name.length + entry.data.length
  }

  const centralOffset = offset
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0)
  const end = endOfCentralDirectory(entries.length, centralSize, centralOffset)
  writeFileSync(path, Buffer.concat([...localParts, ...centralParts, end]))
}

function localHeader(name: Buffer, data: Buffer, crc: number, date: Date): Buffer {
  const header = Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50, 0)
  header.writeUInt16LE(20, 4)
  header.writeUInt16LE(0x0800, 6)
  header.writeUInt16LE(0, 8)
  header.writeUInt16LE(dosTime(date), 10)
  header.writeUInt16LE(dosDate(date), 12)
  header.writeUInt32LE(crc, 14)
  header.writeUInt32LE(data.length, 18)
  header.writeUInt32LE(data.length, 22)
  header.writeUInt16LE(name.length, 26)
  header.writeUInt16LE(0, 28)
  return header
}

function centralHeader(
  name: Buffer,
  data: Buffer,
  crc: number,
  offset: number,
  date: Date,
): Buffer {
  const header = Buffer.alloc(46 + name.length)
  header.writeUInt32LE(0x02014b50, 0)
  header.writeUInt16LE(20, 4)
  header.writeUInt16LE(20, 6)
  header.writeUInt16LE(0x0800, 8)
  header.writeUInt16LE(0, 10)
  header.writeUInt16LE(dosTime(date), 12)
  header.writeUInt16LE(dosDate(date), 14)
  header.writeUInt32LE(crc, 16)
  header.writeUInt32LE(data.length, 20)
  header.writeUInt32LE(data.length, 24)
  header.writeUInt16LE(name.length, 28)
  header.writeUInt16LE(0, 30)
  header.writeUInt16LE(0, 32)
  header.writeUInt16LE(0, 34)
  header.writeUInt16LE(0, 36)
  header.writeUInt32LE(0, 38)
  header.writeUInt32LE(offset, 42)
  name.copy(header, 46)
  return header
}

function endOfCentralDirectory(entryCount: number, centralSize: number, centralOffset: number): Buffer {
  const header = Buffer.alloc(22)
  header.writeUInt32LE(0x06054b50, 0)
  header.writeUInt16LE(0, 4)
  header.writeUInt16LE(0, 6)
  header.writeUInt16LE(entryCount, 8)
  header.writeUInt16LE(entryCount, 10)
  header.writeUInt32LE(centralSize, 12)
  header.writeUInt32LE(centralOffset, 16)
  header.writeUInt16LE(0, 20)
  return header
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff
  for (const byte of data) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xff]
  }
  return (crc ^ 0xffffffff) >>> 0
}

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let crc = index
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
  }
  return crc >>> 0
})

function dosTime(date: Date): number {
  return (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
}

function dosDate(date: Date): number {
  return ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
}

function timestampForFile(value: string): string {
  return value.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}
