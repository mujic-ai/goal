import type { ConfigGetInput, ConfigSetInput } from '../../shared/types/config'

export function getConfig(input: ConfigGetInput) {
  return window.atlas.config.get(input)
}

export function setConfig(input: ConfigSetInput) {
  return window.atlas.config.set(input)
}
