import React from 'react';
import { useTranslation } from 'react-i18next';

const statusMap = {
  PENDING:      { cls: 'badge-pending',      key: 'status.PENDING' },
  VERIFIED:     { cls: 'badge-verified',     key: 'status.VERIFIED' },
  REJECTED:     { cls: 'badge-rejected',     key: 'status.REJECTED' },
  APPROVED:     { cls: 'badge-cost-assigned', key: 'status.APPROVED' },
  COST_ASSIGNED:{ cls: 'badge-cost-assigned', key: 'status.APPROVED' },
  PAID:         { cls: 'badge-paid',         key: 'status.PAID' },
  GIVEN:        { cls: 'badge-given',        key: 'status.GIVEN' },
};

export default function StatusBadge({ status }) {
  const { t } = useTranslation();
  const config = statusMap[status] || { cls: 'bg-secondary text-white', key: null };
  const label = config.key ? t(config.key) : status;
  return <span className={`status-badge ${config.cls}`}>{label}</span>;
}
