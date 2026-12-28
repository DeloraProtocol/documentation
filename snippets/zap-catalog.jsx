import { useConnectedChains } from "/snippets/api-metadata.jsx";

// Group protocol versions in the summary. Keep the API label on each vault.
const families = {
  "Morpho V1": "Morpho",
  "Morpho V2": "Morpho",
  "Euler EVK": "Euler",
  "Aave V3 StataToken": "Aave",
  "Fluid fToken": "Fluid",
  "Yearn V3": "Yearn",
  "Veranta LP": "Veranta",
};

const icons = {
  Morpho: "morpho-blue.webp",
  Euler: "euler-v2.webp",
  Aave: "aave-v3.webp",
  Fluid: "fluid.png",
  Yearn: "yearn.png",
  Veranta: "veranta.webp",
  Spark: "spark.webp",
  Aqua0: "aqua0.png",
};

const byName = (a, b) => a.name.localeCompare(b.name);
const unique = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

const catalogRows = ({ vaults, aqua0 = [], aqua0Solana = [] }) => {
  const shares = vaults.map((v) => ({
    ...v,
    family: v.protocol === "ERC-4626" ? v.project || v.protocol : families[v.protocol] || v.protocol,
    exit: v.supportsRedeem ? "Redeem" : null,
  }));
  const principal = [...aqua0, ...aqua0Solana].map((v) => ({
    ...v,
    family: "Aqua0",
    protocol: "Aqua0",
    name: v.name || "Aqua0 " + v.assetSymbol,
    exit: "Withdraw",
  }));
  const rows = [...shares, ...principal].map((v) => ({
    ...v,
    id: v.destinationChainId ?? v.chainId,
    address: v.destinationCurrency ?? v.vault,
  }));
  if (rows.some((v) => !v.id || !v.family || !v.address || !v.asset || !v.assetSymbol || !v.name)) {
    throw new Error("Incomplete vault metadata");
  }
  return rows.sort(byName);
};

const useVaultCatalog = () => {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("https://api.delora.build/v1/zaps/vaults", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Catalog unavailable");
        const data = await response.json();
        if (typeof data.enabled !== "boolean") throw new Error("Invalid catalog");
        const rows = data.enabled ? catalogRows(data) : [];
        if (active) setResult({ enabled: data.enabled, rows });
      } catch {
        if (active) setResult({ error: true });
      } finally {
        clearTimeout(timer);
      }
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);
  return [result, () => {
    setResult(null);
    setAttempt(attempt + 1);
  }];
};

const ChainIcon = ({ chain, decorative }) => chain.logoURI ? (
  <img src={chain.logoURI} alt={decorative ? "" : chain.name} title={chain.name} width="20" height="20" />
) : <span>{chain.name}</span>;

const CatalogTable = ({ kind, title, columns, children }) => (
  <div className="provider-tables-scroll not-prose">
    <table className="zap-table" data-kind={kind} aria-label={title}>
      <thead>
        <tr>{columns.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

const VaultAddress = ({ address, chain }) => {
  const [status, setStatus] = useState("");
  const explorer = chain.blockExplorerUrls;
  const link = typeof explorer === "string" && explorer.startsWith("https://")
    ? explorer.replace(/\/$/, "") + (chain.chainType === "SVM" ? "/account/" : "/address/") + address
    : null;
  const short = address.slice(0, 6) + "…" + address.slice(-4);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setStatus("Copied");
    } catch {
      setStatus("Select address");
    }
  };
  useEffect(() => {
    if (status !== "Copied") return;
    const timer = setTimeout(() => setStatus(""), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  if (status === "Select address") {
    return <input className="zap-manual" aria-label="Copy vault address manually" readOnly value={address}
      onFocus={(event) => event.target.select()} onBlur={() => setStatus("")} />;
  }
  return (
    <div className="zap-address">
      {link ? <a href={link} target="_blank" rel="noopener noreferrer" title={address}>{short}</a> : <span title={address}>{short}</span>}
      <button type="button" onClick={copy} aria-label={"Copy vault address " + address} title="Copy vault address">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="8" y="8" width="13" height="13" rx="2" />
          <path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1" />
        </svg>
      </button>
      <span role="status">{status}</span>
    </div>
  );
};

const pageSize = 10;

export const ZapCatalog = () => {
  const chains = useConnectedChains();
  const [catalog, retry] = useVaultCatalog();
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(0);

  if (!catalog) return <p role="status">Loading vaults…</p>;
  if (catalog.error) return (
    <p role="alert">Couldn’t load the vault catalog. <button type="button" className="zap-retry" onClick={retry}>Try again</button></p>
  );
  const { rows, enabled } = catalog;
  if (!enabled) return <p role="status">New Zaps are paused. You can still track submitted transactions.</p>;
  if (!rows.length) return <p role="status">No vaults are currently listed.</p>;

  const chainById = new Map(chains.map((c) => [Number(c.id), c]));
  const networks = [...new Set(rows.map((v) => v.id))].map((id) => {
    const chain = chainById.get(id) || { id, name: "Chain " + id };
    return { ...chain, vaults: rows.filter((v) => v.id === id) };
  }).sort(byName);
  const protocols = unique(rows.map((v) => v.family)).map((name) => {
    const vaults = rows.filter((v) => v.family === name);
    const ids = new Set(vaults.map((v) => v.id));
    return { name, vaults, chains: networks.filter((c) => ids.has(c.id)) };
  }).sort((a, b) => b.vaults.length - a.vaults.length);

  const filter = (next) => {
    setFilters(next);
    setPage(0);
  };
  const query = (filters.search || "").trim();
  const lower = query.toLowerCase();
  const matches = rows.filter((v) => {
    if (filters.family && filters.family !== v.family) return false;
    if (filters.chain && filters.chain !== String(v.id)) return false;
    if (filters.token && filters.token !== v.assetSymbol) return false;
    if (!query) return true;
    const text = [v.name, v.protocol, v.family, v.project, v.assetSymbol, v.shareSymbol, v.id, chainById.get(v.id)?.name].join(" ");
    return text.toLowerCase().includes(lower) || [v.address, v.asset].some((address) =>
      address.startsWith("0x") ? address.toLowerCase().includes(lower) : address.includes(query)
    );
  });
  const start = page * pageSize;
  const count = matches.length;
  const pageLabel = count > pageSize ? (start + 1) + "–" + Math.min(start + pageSize, count) + " of " : "";
  const options = [
    ["family", "All protocols", protocols.map((p) => [p.name, p.name])],
    ["chain", "All chains", networks.map((c) => [c.id, c.name])],
    ["token", "All tokens", unique(rows.map((v) => v.assetSymbol)).map((token) => [token, token])],
  ];

  return (
    <div className="zap-catalog">
      <h2 id="supported-protocols">Supported Protocols</h2>
      <CatalogTable kind="protocols" title="Supported protocols" columns={["Protocol", "Vaults", "Operations", "Chains"]}>
        {protocols.map(({ name, vaults, chains }) => (
          <tr key={name}>
            <td>
              <a href="#vault-explorer" className="provider-name" onClick={() => filter({ family: name })}>
                {icons[name] && <img src={"/images/protocols/" + icons[name]} width="18" height="18" alt="" />}
                <strong>{name}</strong>
              </a>
            </td>
            <td>{vaults.length}<span className="zap-mobile">{vaults.length === 1 ? " vault" : " vaults"}</span></td>
            <td>{["Deposit", ...unique(vaults.map((v) => v.exit).filter(Boolean))].join(", ")}</td>
            <td>
              <div className="provider-chains">
                {chains.map((chain) => <ChainIcon key={chain.id} chain={chain} />)}
              </div>
            </td>
          </tr>
        ))}
      </CatalogTable>

      <h2 id="supported-chains">Supported Chains</h2>
      <CatalogTable kind="chains" title="Supported chains" columns={["Chain", "Chain ID", "Protocols", "Underlying tokens"]}>
        {networks.map((c) => (
          <tr key={c.id}>
            <td>
              <a href="#vault-explorer" className="provider-name" onClick={() => filter({ chain: String(c.id) })}>
                {c.logoURI && <ChainIcon chain={c} decorative />}
                <strong>{c.name}</strong>
              </a>
            </td>
            <td><span className="zap-mobile">ID </span><code>{c.id}</code></td>
            <td>{unique(c.vaults.map((v) => v.family)).join(", ")}</td>
            <td><span className="zap-mobile">Tokens · </span>{unique(c.vaults.map((v) => v.assetSymbol)).join(", ")}</td>
          </tr>
        ))}
      </CatalogTable>

      <h2 id="vault-explorer">Vault Explorer</h2>
      <div className="zap-filters not-prose">
        <input type="search" aria-label="Search vaults" placeholder="Search by name, symbol or address" value={filters.search || ""}
          onChange={(e) => filter({ ...filters, search: e.target.value })} />
        {options.map(([key, label, items]) => (
          <select key={key} aria-label={label} value={filters[key] || ""} onChange={(e) => filter({ ...filters, [key]: e.target.value })}>
            <option value="">{label}</option>
            {items.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        ))}
      </div>
      <div className="zap-controls not-prose">
        <span role="status">{count ? pageLabel + count + (count === 1 ? " vault" : " vaults") : "No matching vaults"}</span>
        <button type="button" onClick={() => filter({})}>Clear filters</button>
      </div>
      {matches.length > 0 && (
        <CatalogTable kind="vaults" title="Vault explorer" columns={["Vault", "Chain", "Asset", "Vault address"]}>
          {matches.slice(start, start + pageSize).map((v) => {
            const chain = chainById.get(v.id) || { name: "Chain " + v.id };
            return (
              <tr key={v.id + ":" + v.address}>
                <td>
                  <strong>{v.name}</strong>
                  <small>{v.protocol}{v.execution === "owner-handoff" ? " · Owner handoff" : !v.exit ? " · Deposit only" : ""}</small>
                </td>
                <td>{chain.name}</td>
                <td title={v.asset}>{v.assetSymbol}</td>
                <td><VaultAddress address={v.address} chain={chain} /></td>
              </tr>
            );
          })}
        </CatalogTable>
      )}
      {matches.length > pageSize && (
        <div className="zap-controls not-prose">
          <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1} of {Math.ceil(matches.length / pageSize)}</span>
          <button type="button" disabled={start + pageSize >= matches.length} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};
