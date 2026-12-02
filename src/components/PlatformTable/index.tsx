import { useState } from 'react';
import { Table as AntTable } from 'antd';
import type { TableProps } from 'antd';

/** Platform-wide display order, independent of business identifiers. */
function PlatformTable<RecordType extends object = any>(props: TableProps<RecordType>) {
  const [page, setPage] = useState(props.pagination === false ? 1 : props.pagination?.defaultCurrent ?? 1);
  const [size, setSize] = useState(props.pagination === false ? 10 : props.pagination?.defaultPageSize ?? 10);
  const pagination = props.pagination;
  const current = pagination === false ? 1 : pagination?.current ?? page;
  const pageSize = pagination === false ? 10 : pagination?.pageSize ?? size;
  const columns = props.columns ?? [];
  const businessColumns = columns.filter(column => column.title !== '序号');
  const numberedColumns: TableProps<RecordType>['columns'] = [{
    title: '序号', key: '__platform_sequence', width: 72, align: 'center',
    fixed: businessColumns.some(column => column.fixed === 'left' || column.fixed === true) ? 'left' : undefined,
    render: (_value, _record, index) => (current - 1) * pageSize + index + 1,
    onCell: () => ({ style: { fontVariantNumeric: 'tabular-nums', color: '#595959', whiteSpace: 'nowrap' } }),
  }, ...businessColumns];
  return <AntTable<RecordType> {...props} columns={numberedColumns} onChange={(next, filters, sorter, extra) => {
    setPage(next.current ?? 1);
    setSize(next.pageSize ?? 10);
    props.onChange?.(next, filters, sorter, extra);
  }} />;
}

export default Object.assign(PlatformTable, {
  SELECTION_COLUMN: AntTable.SELECTION_COLUMN,
  EXPAND_COLUMN: AntTable.EXPAND_COLUMN,
  Column: AntTable.Column,
  ColumnGroup: AntTable.ColumnGroup,
  Summary: AntTable.Summary,
});
