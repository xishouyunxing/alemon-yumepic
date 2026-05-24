export type CommandParseResult = {
  matched: boolean
  prompt: string
}

export function parseCommand(text: string | undefined, command: string): CommandParseResult {
  const value = (text || '').trim()
  const prefix = `/${command}`
  if (value !== prefix && !value.startsWith(`${prefix} `)) {
    return { matched: false, prompt: '' }
  }
  return {
    matched: true,
    prompt: value.slice(prefix.length).trim()
  }
}

export function buildProviderRequest(prompt: string, config: { size: string; quality: any; n: number; format: any }) {
  return {
    prompt,
    size: config.size,
    quality: config.quality,
    n: config.n,
    format: config.format
  }
}
