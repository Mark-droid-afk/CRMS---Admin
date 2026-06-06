import React from "react";
import { CampaignStatus } from "@/components/campaigns/types";

interface Props {
  status: CampaignStatus;
}

const statusConfig: Record<CampaignStatus, { label: string; classes: string }> = {
  active:    { label: "Active",    classes: "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800" },
  draft:     { label: "Draft",     classes: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600" },
  ended:     { label: "Ended",     classes: "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-gray-600" },
  scheduled: { label: "Scheduled", classes: "bg-gray-900 dark:bg-gray-600 text-white border border-gray-900 dark:border-gray-500" },
};

const CampaignStatusBadge: React.FC<{ status: CampaignStatus }> = ({ status }) => {
  const { label, classes } = statusConfig[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium tracking-wide whitespace-nowrap ${classes}`}>
      {label}
    </span>
  );
};

export default CampaignStatusBadge;


