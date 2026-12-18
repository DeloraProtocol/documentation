const CACHE_TTL = 60 * 60 * 1000;
const RATE_LIMIT_WINDOW = 2 * CACHE_TTL;
const RATE_LIMIT_KEY = "delora-docs:metadata-rate-limit-reset";

const readStoredMetadata = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

const storeMetadata = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in restricted browsers.
  }
};

export const useApiMetadata = (endpoint, bundledData, selectData) => {
  const [data, setData] = useState(bundledData);

  useEffect(() => {
    const cacheKey = "delora-docs:metadata:" + endpoint;
    const cached = readStoredMetadata(cacheKey);
    const cachedData = cached?.data;
    if (cachedData) setData(cachedData);

    const now = Date.now();
    const blockedUntil = readStoredMetadata(RATE_LIMIT_KEY);
    if (cached?.refreshAfter > now || blockedUntil > now) return;

    let cancelled = false;
    const refresh = async () => {
      try {
        const response = await fetch("https://api.delora.build/v1/" + endpoint, {
          headers: { accept: "application/json" },
        });
        if (response.status === 429) {
          const receivedAt = Date.now();
          const reset = Date.parse(response.headers.get("X-RateLimit-Reset"));
          storeMetadata(RATE_LIMIT_KEY, reset > receivedAt ? reset : receivedAt + RATE_LIMIT_WINDOW);
          return;
        }

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const nextData = selectData(await response.json());
        if (!nextData) throw new Error("Invalid metadata response");

        storeMetadata(cacheKey, { data: nextData, refreshAfter: Date.now() + CACHE_TTL });
        if (!cancelled) setData(nextData);
      } catch {
        // Keep the cached or bundled metadata when the API is unavailable.
      }
    };

    refresh();
    return () => { cancelled = true; };
  }, [endpoint, bundledData, selectData]);

  return data;
};

const ICON_BASE = 'https://raw.githubusercontent.com/DeloraProtocol/types/main/src/assets/icons/chains/';

// Bundled from the Delora API chain configuration for when live metadata is unavailable.
const BUNDLED_CHAINS = [
  [1, 'eth', 'Ethereum', 'EVM', 'ethereum.svg'],
  [10, 'opt', 'Optimism', 'EVM', 'optimism.svg'],
  [25, 'cro', 'Cronos', 'EVM', 'cronos.svg'],
  [56, 'bsc', 'BSC', 'EVM', 'bsc.svg'],
  [100, 'dai', 'Gnosis', 'EVM', 'gnosis.svg'],
  [130, 'uni', 'Unichain', 'EVM', 'unichain.svg'],
  [137, 'pol', 'Polygon', 'EVM', 'polygon.svg'],
  [143, 'mon', 'Monad', 'EVM', 'monad.svg'],
  [146, 'son', 'Sonic', 'EVM', 'sonic.svg'],
  [480, 'wcc', 'World Chain', 'EVM', 'worldChain.svg'],
  [999, 'hyp', 'HyperEVM', 'EVM', 'hyperevm.svg'],
  [1088, 'mam', 'Metis', 'EVM', 'metis.svg'],
  [1868, 'soe', 'Soneium', 'EVM', 'soneium.svg'],
  [4326, 'meg', 'MegaETH', 'EVM', 'megaeth.svg'],
  [4663, 'rob', 'Robinhood', 'EVM', 'robinhood.svg'],
  [5000, 'mnt', 'Mantle', 'EVM', 'mantle.svg'],
  [5042, 'arc', 'Arc', 'EVM', 'arc.svg'],
  [8453, 'bas', 'Base', 'EVM', 'base.svg'],
  [9745, 'pla', 'Plasma', 'EVM', 'plasma.svg'],
  [42161, 'arb', 'Arbitrum', 'EVM', 'arbitrum.svg'],
  [42220, 'cel', 'Celo', 'EVM', 'celo.svg'],
  [43114, 'ava', 'Avalanche', 'EVM', 'avalanche.svg'],
  [57073, 'ink', 'Ink', 'EVM', 'ink.svg'],
  [59144, 'lna', 'Linea', 'EVM', 'linea.svg'],
  [80094, 'ber', 'Berachain', 'EVM', 'berachain.svg'],
  [81457, 'bls', 'Blast', 'EVM', 'blast.svg'],
  [534352, 'scl', 'Scroll', 'EVM', 'scroll.svg'],
  [747474, 'kat', 'Katana', 'EVM', 'katana.svg'],
  [1000000001, 'sol', 'Solana', 'SVM', 'solana.svg'],
].map(([id, key, name, chainType, icon]) => ({
  id, key, name, chainType, logoURI: ICON_BASE + icon,
})).concat({
  id: 1000000003,
  key: 'trx',
  name: 'Tron',
  chainType: 'MVM',
  logoURI: 'https://raw.githubusercontent.com/AlyraLabs/types/main/src/assets/icons/chains/tron.svg',
});

const selectChains = (response) =>
  Array.isArray(response?.chains) && response.chains.length ? response.chains : null;

export const useConnectedChains = () => useApiMetadata("chains", BUNDLED_CHAINS, selectChains);
