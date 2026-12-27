interface ChartDataTableProps {
  caption: string;
  categoryHeading: string;
  valueHeading: string;
  rows: { key: string; name: string; value: string }[];
}

/** The data of a chart as a table for screen readers; not shown on screen. */
export function ChartDataTable({
  caption,
  categoryHeading,
  valueHeading,
  rows,
}: ChartDataTableProps) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{categoryHeading}</th>
            <th scope="col">{valueHeading}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.name}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
