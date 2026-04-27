import React from 'react';
import { Badge } from './Badge';

const statusMap = {
  processed: { variant: 'success', label: 'Processed' },
  pending:   { variant: 'warning', label: 'Pending' },
  error:     { variant: 'error',   label: 'Error' },
};

export function StatusBadge({ status }) {
  const map = statusMap[status] || { variant: 'default', label: status };
  return <Badge variant={map.variant}>{map.label}</Badge>;
}
