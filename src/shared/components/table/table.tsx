export interface TableColumn {
  /** Header label (e.g. "/ Company") */
  header: string;
  /** Key to access the value in each row */
  key: string;
}

interface DataTableProps {
  columns: TableColumn[];
  rows: Record<string, string>[];
  className?: string;
}

export default function DataTable({ columns, rows, className }: DataTableProps) {
  if (columns.length === 0 || rows.length === 0) return null;

  return (
    <div className={className}>
      <div className="overflow-x-auto w-full not-prose">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    dangerouslySetInnerHTML={{ __html: row[col.key] ?? "" }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
