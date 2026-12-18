import { useApiMetadata, useConnectedChains } from "/snippets/api-metadata.jsx";

const PROVIDER_ICON_BASE = "https://raw.githubusercontent.com/DeloraProtocol/types/main/src/assets/icons/bridges/";
const SUNSWAP_ICON = "https://sun.io/favicon.ico";

// Based on the API adapter registry and the live provider list for Tron.
const BUNDLED_PROVIDERS = [
  ["ACROSS", "Across", "BRIDGE", "across.svg",
    [1, 10, 56, 130, 137, 143, 480, 999, 1868, 4326, 4663, 5042, 8453, 9745, 42161, 57073, 81457, 534352]],
  ["RELAY", "Relay", "MULTI", "relay.svg",
    [1, 10, 25, 56, 100, 130, 137, 143, 146, 324, 480, 747, 999, 1088, 1135, 1329, 1514, 1868, 1923, 2741, 4326, 4663, 5000, 5042, 8453, 9745, 33139, 34443, 42161, 42220, 43111, 43114, 57073, 59144, 80094, 81457, 98866, 534352, 747474, 21000000, 1000000001, 1000000003]],
  ["MAYAN_SWIFT", "Mayan Swift", "BRIDGE", "mayan.svg",
    [1, 10, 56, 130, 137, 143, 8453, 42161, 43114, 1000000001]],
  ["MAYAN_MCTP", "Mayan MCTP", "BRIDGE", "mayan.svg",
    [1, 10, 56, 130, 137, 143, 999, 8453, 42161, 43114, 1000000001]],
  ["MAYAN_FAST_MCTP", "Mayan Fast MCTP", "BRIDGE", "mayan.svg",
    [1, 10, 56, 130, 137, 143, 999, 8453, 42161, 43114, 1000000001]],
  ["GASZIP", "GasZip", "BRIDGE", "gaszip.svg",
    [1, 10, 25, 56, 100, 130, 137, 143, 146, 324, 480, 747, 999, 1088, 1135, 1329, 1514, 1868, 1923, 2741, 4326, 4663, 5000, 5042, 8453, 9745, 33139, 34443, 42161, 42220, 43111, 43114, 57073, 59144, 80094, 81457, 98866, 534352, 747474, 21000000, 1000000001]],
  ["JUPITER", "Jupiter", "EXCHANGE", "jupiter.svg",
    [1000000001]],
  ["OKX", "OKX", "EXCHANGE", "okx.svg",
    [1, 10, 25, 56, 130, 137, 143, 146, 324, 1088, 4663, 5000, 8453, 9745, 42161, 43114, 59144, 81457, 534352, 1000000001]],
  ["SYMBIOSIS", "Symbiosis", "BRIDGE", "symbiosis.svg",
    [1, 10, 25, 56, 100, 130, 137, 143, 146, 324, 999, 1088, 1329, 1868, 2741, 4663, 5000, 8453, 9745, 33139, 34443, 42161, 43114, 59144, 80094, 534352, 747474]],
  ["NORDSTERN", "Nordstern", "EXCHANGE", "nordstern.svg",
    [1, 10, 56, 100, 130, 137, 143, 146, 480, 999, 1088, 1868, 4663, 5000, 8453, 9745, 42161, 42220, 43114, 57073, 59144, 80094, 81457, 534352, 747474]],
  ["KYBERSWAP", "KyberSwap", "EXCHANGE", "kyberswap.svg",
    [1, 10, 56, 130, 137, 143, 146, 999, 4326, 4663, 5000, 5042, 8453, 9745, 42161, 43114, 59144, 80094]],
  ["DFLOW", "DFlow", "EXCHANGE", "dflow.svg",
    [1000000001]],
  ["NEAR_INTENTS", "NEAR Intents", "BRIDGE", "near.svg",
    [1, 10, 56, 100, 137, 143, 8453, 42161, 43114, 80094, 1000000001, 1000000003]],
  ["FLY", "Fly", "EXCHANGE", "fly.svg",
    [1, 10, 56, 130, 137, 143, 146, 999, 1088, 4326, 5042, 8453, 9745, 42161, 43114, 57073, 59144, 80094, 81457, 534352, 747474]],
  ["SUNSWAP", "SunSwap", "EXCHANGE", null,
    [1000000003]],
].map(([key, name, category, icon, supportedChains]) => ({
  key, name, category, supportedChains, logoURI: icon ? PROVIDER_ICON_BASE + icon : null,
}));

const BUNDLED_TOOLS = {
  bridges: BUNDLED_PROVIDERS.filter(({ category }) => category !== "EXCHANGE"),
  exchanges: BUNDLED_PROVIDERS.filter(({ category }) => category !== "BRIDGE"),
};

const selectTools = (response) =>
  Array.isArray(response?.bridges) && Array.isArray(response.exchanges) ? response : null;

const ProviderTable = ({ providers, showChains, showTooltip, hideTooltip, headingId }) => {
  if (!providers.length) return <p>-</p>;

  return (
    <table className="provider-table not-prose" role="table" aria-labelledby={headingId}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">Name</th>
          <th role="columnheader" scope="col">Key</th>
          {showChains && <th role="columnheader" scope="col">Supported Chains</th>}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {providers.map((provider) => (
          <tr role="row" key={provider.key}>
            <td role="cell">
              <div className="provider-name">
                {provider.logoURI && <img src={provider.logoURI} alt="" width="16" height="16" />}
                <strong>{provider.name}</strong>
              </div>
            </td>
            <td role="cell"><code>{provider.key}</code></td>
            {showChains && (
              <td role="cell">
                <div className="provider-chains">
                  {provider.supportedChains.map((chain) => (
                    <img
                      key={chain.id}
                      src={chain.logoURI}
                      alt={chain.name}
                      width="24"
                      height="24"
                      tabIndex={0}
                      onMouseEnter={(event) => showTooltip(event, chain.name)}
                      onMouseLeave={hideTooltip}
                      onFocus={(event) => showTooltip(event, chain.name)}
                      onBlur={hideTooltip}
                    />
                  ))}
                </div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export const ProviderTables = ({ chainId }) => {
  const chains = useConnectedChains();
  const tools = useApiMetadata("tools", BUNDLED_TOOLS, selectTools);
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    const hideTooltip = () => setTooltip(null);
    const dismissTooltip = (event) => {
      if (event.key === "Escape") hideTooltip();
    };
    window.addEventListener("scroll", hideTooltip, true);
    window.addEventListener("resize", hideTooltip);
    window.addEventListener("keydown", dismissTooltip);
    return () => {
      window.removeEventListener("scroll", hideTooltip, true);
      window.removeEventListener("resize", hideTooltip);
      window.removeEventListener("keydown", dismissTooltip);
    };
  }, []);

  const showTooltip = (event, name) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const below = bounds.top < 64;
    const horizontalPosition = bounds.left + bounds.width / 2 < viewportWidth / 2
      ? { left: Math.max(8, bounds.left) }
      : { right: Math.max(8, viewportWidth - bounds.right) };
    setTooltip({
      name,
      below,
      style: { ...horizontalPosition, top: below ? bounds.bottom + 6 : bounds.top - 6 },
    });
  };
  const hideTooltip = () => setTooltip(null);

  const isEvm = chainId == null;
  const selectedChainId = isEvm ? null : Number(chainId);
  const selectedChainIds = isEvm
    ? new Set(chains.filter((chain) => chain.chainType === "EVM").map((chain) => Number(chain.id)))
    : new Set([selectedChainId]);
  const chainsById = new Map(chains.map((chain) => [Number(chain.id), chain]));
  const supportsNetwork = (provider) =>
    provider.supportedChains.some((id) => selectedChainIds.has(Number(id)));

  const withConnectedChains = (providers) => providers
    .filter(supportsNetwork)
    .map((provider) => ({
      ...provider,
      supportedChains: provider.supportedChains
        .map(Number)
        .filter((id) => id !== selectedChainId && chainsById.has(id))
        .sort((a, b) => a - b)
        .map((id) => chainsById.get(id)),
    }))
    .filter((provider) => provider.supportedChains.length)
    .sort((a, b) => b.supportedChains.length - a.supportedChains.length);

  // NEAR Intents supports Tron as a destination only.
  const bridges = withConnectedChains(tools.bridges.filter(
    (bridge) => selectedChainId !== 1000000003 || bridge.key !== "NEAR_INTENTS"
  ));
  const exchanges = (isEvm
    ? withConnectedChains(tools.exchanges)
    : tools.exchanges.filter(supportsNetwork).sort((a, b) => a.name.localeCompare(b.name))
  ).map((exchange) => exchange.key === "SUNSWAP"
    ? { ...exchange, logoURI: SUNSWAP_ICON }
    : exchange
  );

  return (
    <>
      <div className="provider-tables-scroll">
        <div className="provider-tables">
          <h2 id="supported-bridges">Supported Bridges</h2>
          <ProviderTable
            providers={bridges}
            showChains
            showTooltip={showTooltip}
            hideTooltip={hideTooltip}
            headingId="supported-bridges"
          />
          <h2 id="supported-exchanges">Supported Exchanges</h2>
          <ProviderTable
            providers={exchanges}
            showChains={isEvm}
            showTooltip={showTooltip}
            hideTooltip={hideTooltip}
            headingId="supported-exchanges"
          />
        </div>
      </div>
      {tooltip && (
        <div
          className="provider-chain-tooltip not-prose"
          data-below={tooltip.below}
          style={tooltip.style}
          aria-hidden="true"
        >
          {tooltip.name}
        </div>
      )}
    </>
  );
};
