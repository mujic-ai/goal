const { execFile } = require('node:child_process')
const { readdir } = require('node:fs/promises')
const { join } = require('node:path')
const { promisify } = require('node:util')

const execFileAsync = promisify(execFile)

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') {
    return
  }

  const appName = await findAppName(context.appOutDir)
  const appPath = join(context.appOutDir, appName)
  await execFileAsync('codesign', ['--force', '--deep', '--sign', '-', appPath])
}

async function findAppName(appOutDir) {
  const entries = await readdir(appOutDir)
  const appName = entries.find((entry) => entry.endsWith('.app'))
  if (!appName) {
    throw new Error(`No .app bundle found in ${appOutDir}`)
  }
  return appName
}
