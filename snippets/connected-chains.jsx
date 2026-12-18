import { useConnectedChains } from "/snippets/api-metadata.jsx";

export const SupportedChains = () => {
  const PRIORITY_ORDER = {
    eth: 0,
    sol: 1,
    trx: 2,
  };
  const chains = useConnectedChains();

  return (
    <div className="not-prose overflow-x-auto">
      <table className="min-w-[640px] w-full text-sm table-auto">
        <thead>
          <tr className="border-b border-gray-800 text-left">
            <th className="py-2">Chain Name</th>
            <th className="py-2">Chain ID</th>
            <th className="py-2">Key</th>
            <th className="py-2">Chain Type</th>
          </tr>
        </thead>

        <tbody>
          {chains
            .slice()
            .sort((a, b) => {
              const aPriority = PRIORITY_ORDER[a.key] ?? 100;
              const bPriority = PRIORITY_ORDER[b.key] ?? 100;

              if (aPriority !== bPriority) {
                return aPriority - bPriority;
              }

              return a.id - b.id;
            })
          .map((c) => (
            <tr key={c.key} className="border-b border-gray-800">
              <td className="py-2">
                <div className="flex items-center gap-2">
                  <img
                    src={c.logoURI}
                    alt={c.name}
                    className="h-4 w-4 object-contain"
                  />
                  <span className="font-medium">{c.name}</span>
                </div>
              </td>

              <td className="py-2">
                <code>{c.id}</code>
              </td>

              <td className="py-2">
                <code>{c.key}</code>
              </td>

              <td className="py-2 font-medium">
                {c.chainType}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
