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
                <img src={provider.logoURI} alt="" width="16" height="16" />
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
  const [chains, setChains] = useState(null);
  const [tools, setTools] = useState(null);
  const [error, setError] = useState(null);
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    fetch("https://api.delora.build/v1/chains")
      .then((response) => response.json())
      .then((data) => setChains(data.chains))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    fetch("https://api.delora.build/v1/tools")
      .then((response) => response.json())
      .then(setTools)
      .catch((err) => setError(err.message));
  }, []);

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

  if (error) return <div>Error: {error}</div>;
  if (!chains || !tools) return <div>Loading...</div>;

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

  const bridges = withConnectedChains(tools.bridges);
  const exchanges = isEvm
    ? withConnectedChains(tools.exchanges)
    : tools.exchanges.filter(supportsNetwork).sort((a, b) => a.name.localeCompare(b.name));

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
