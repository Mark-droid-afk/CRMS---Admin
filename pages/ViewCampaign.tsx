"use client";

import React, { useState, useEffect } from "react";
import { CampaignProvider, useCampaigns } from "@/components/campaigns/CampaignsContext";
import CampaignCard from "@/components/campaigns/Campaigncard";
import CampaignForm from "@/components/campaigns/CampaignForm";
import CampaignDetail from "@/components/campaigns/CampaignDetails";
import type { CampaignTab } from "@/components/campaigns/types";
import { CampaignsSkeleton } from "@/components/shared/LoadingScreen";

const TABS: { id: CampaignTab; label: string }[] = [
  { id: "list",    label: "Campaign List" },
  { id: "drafts",  label: "Drafts"        },
  { id: "history", label: "History"       },
];

function CampaignsContent() {
  const [activeTab, setActiveTab] = useState<CampaignTab>("list");
  const [isLoading, setIsLoading] = useState(true);
  const { campaigns, openCreateForm, isFormOpen, setIsFormOpen, createCampaign } = useCampaigns();

  useEffect(() => { const t = setTimeout(() => setIsLoading(false), 800); return () => clearTimeout(t); }, []);

  const filtered = campaigns.filter((c) => {
    if (activeTab === "list")    return c.status === "active" || c.status === "scheduled";
    if (activeTab === "drafts")  return c.status === "draft";
    if (activeTab === "history") return c.status === "ended";
    return false;
  });

  const tabCount = (tab: CampaignTab) => campaigns.filter((c) => {
    if (tab === "list")    return c.status === "active" || c.status === "scheduled";
    if (tab === "drafts")  return c.status === "draft";
    if (tab === "history") return c.status === "ended";
    return false;
  }).length;

  if (isLoading) return <CampaignsSkeleton />;

  return (
    <div className="h-full flex flex-col" style={{ animation: "tabFadeIn 0.25s ease both" }}>
      <div className="bg-white dark:bg-transparent border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Campaigns</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage your marketing campaigns</p>
          </div>
          <button onClick={openCreateForm}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-sm">
            <span className="text-base leading-none">+</span>Create Campaign
          </button>
        </div>
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`relative px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === tab.id
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}>
              {tab.label}
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                activeTab === tab.id
                  ? "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
              }`}>{tabCount(tab.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <span className="text-4xl mb-3">
              {activeTab === "list" ? "📭" : activeTab === "drafts" ? "📝" : "🗂️"}
            </span>
            <p className="text-gray-500 dark:text-gray-400 font-medium">
              {activeTab === "list" ? "No active campaigns" : activeTab === "drafts" ? "No drafted campaigns" : "No campaign history yet"}
            </p>
            {activeTab !== "history" && (
              <button onClick={openCreateForm} className="mt-3 text-sm text-blue-600 hover:underline font-medium">
                Create one now →
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((c) => <CampaignCard key={c.id} campaign={c} showStop={activeTab === "list"} />)}
          </div>
        )}
      </div>

      <CampaignForm isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}
        onCreate={(data, asDraft) => createCampaign(data, asDraft)} />
      <CampaignDetail />

      <style>{`@keyframes tabFadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  );
}

const ViewCampaign: React.FC = () => (
  <CampaignProvider><CampaignsContent /></CampaignProvider>
);

export default ViewCampaign;