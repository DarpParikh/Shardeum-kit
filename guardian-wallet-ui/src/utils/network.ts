export const SHARDEUM_TESTNET_CHAIN_IDS = ['0x1f91', '0x1f6b', '0x1fb6']

export function isCorrectNetwork(chainId: string): boolean {
  return SHARDEUM_TESTNET_CHAIN_IDS.includes(chainId.toLowerCase())
}

export function getNetworkName(chainId: string): string {
  const id = chainId.toLowerCase()

  if (SHARDEUM_TESTNET_CHAIN_IDS.includes(id)) {
    return 'Shardeum Testnet'
  }

  const known: Record<string, string> = {
    '0x1': 'Ethereum Mainnet',
    '0xaa36a7': 'Sepolia',
    '0x89': 'Polygon',
    '0x38': 'BNB Smart Chain',
  }

  return known[id] ?? `Unknown Network (${chainId})`
}

interface EthereumLike {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

export async function getCurrentNetwork(ethereum: EthereumLike) {
  const chainId = (await ethereum.request({ method: 'eth_chainId' })) as string

  return {
    chainId,
    networkName: getNetworkName(chainId),
    isShardeum: isCorrectNetwork(chainId),
  }
}