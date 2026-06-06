import React from "react";
import { CampaignTemplate } from "@/components/campaigns/types";
import { CAMPAIGN_TEMPLATES } from "@/components/campaigns/constants";

interface Props {
  selected: CampaignTemplate;
  onChange: (t: CampaignTemplate) => void;
}

const TEMPLATE_ICONS: Record<CampaignTemplate, string> = {
  announcement: "ti-speakerphone",
  promotional:  "ti-discount",
  newsletter:   "ti-news",
  reminder:     "ti-clock",
};

const TemplatePicker: React.FC<Props> = ({ selected, onChange }) => {
  return (
    <div className="grid grid-cols-2 gap-2">
      {CAMPAIGN_TEMPLATES.map((t) => {
        const isSelected = selected === t.value;
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={`text-left rounded-lg border p-3 transition-all ${
              isSelected
                ? "border-blue-600 bg-blue-50"
                : "border-gray-200 bg-white hover:border-gray-400"
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <i
                className={`ti ${TEMPLATE_ICONS[t.value]}`}
                style={{
                  fontSize: 14,
                  color: isSelected ? "#1d4ed8" : "#6b7280",
                }}
              />
              <p className={`text-sm font-medium ${isSelected ? "text-blue-700" : "text-gray-800"}`}>
                {t.label}
              </p>
            </div>
            <p className="text-xs text-gray-400 leading-snug">{t.description}</p>
          </button>
        );
      })}
    </div>
  );
};

export default TemplatePicker;