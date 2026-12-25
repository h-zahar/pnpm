import fs from 'node:fs'
import os from 'node:os'
// OTHER: an optional package this host cannot use. OWN: one it can.
const mac = process.platform === 'darwin', win = process.platform === 'win32'
export const OTHER = mac ? ['@esbuild/win32-arm64', '0.28.1', '0.28.2'] : ['fsevents', '2.3.2', '2.3.3']
export const OWN = mac ? ['fsevents', '2.3.2', '2.3.3'] : win ? ['@esbuild/win32-x64', '0.28.1', '0.28.2'] : ['@esbuild/linux-x64', '0.28.1', '0.28.2']
// Windows hands out a shortened temp path, which pnpm 11 takes for another folder.
export const TMP = fs.realpathSync.native(os.tmpdir())
export const childEnv = store => {
  const env = { ...process.env, ...(win ? { TEMP: TMP, TMP } : {}), npm_config_store_dir: store, PNPM_CONFIG_STORE_DIR: store }
  for (const k of Object.keys(env)) if (/^(CI|GITHUB_.*|CONTINUOUS_INTEGRATION|PNPM_HOME|XDG_DATA_HOME|npm_.*(?<!store_dir))$/i.test(k)) delete env[k]
  return env
}
export const cmd = (bin, args) => /\.[cm]?js$/.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args]
