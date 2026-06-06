"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { Campaign, CampaignFormData, CampaignStatus } from "@/components/campaigns/types";
import { MOCK_CAMPAIGNS, EMPTY_FORM } from "@/components/campaigns/constants";

interface CampaignContextType {
  campaigns:          Campaign[];
  selectedCampaign:   Campaign | null;
  isFormOpen:         boolean;
  isDetailOpen:       boolean;
  editingCampaign:    Campaign | null;
  formData:           CampaignFormData;
  setSelectedCampaign:(c: Campaign | null) => void;
  setIsFormOpen:      (v: boolean) => void;
  setIsDetailOpen:    (v: boolean) => void;
  setEditingCampaign: (c: Campaign | null) => void;
  setFormData:        (d: CampaignFormData) => void;
  createCampaign:     (data: CampaignFormData, asDraft?: boolean) => void;
  updateCampaign:     (id: string, data: Partial<Campaign>) => void;
  stopCampaign:       (id: string) => void;
  sendCampaign:       (id: string) => void;
  openDetail:         (c: Campaign) => void;
  openCreateForm:     () => void;
  resetForm:          () => void;
}

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

export const CampaignProvider = ({ children }: { children: ReactNode }) => {
  const [campaigns,        setCampaigns]        = useState<Campaign[]>(MOCK_CAMPAIGNS);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [isFormOpen,       setIsFormOpen]       = useState(false);
  const [isDetailOpen,     setIsDetailOpen]     = useState(false);
  const [editingCampaign,  setEditingCampaign]  = useState<Campaign | null>(null);
  const [formData,         setFormData]         = useState<CampaignFormData>(EMPTY_FORM);

  useEffect(() => {
    function checkExpired() {
      const today = new Date().toISOString().split("T")[0];
      setCampaigns((prev) =>
        prev.map((c) =>
          (c.status === "active" || c.status === "scheduled") && c.endDate && c.endDate < today
            ? { ...c, status: "ended" }
            : c
        )
      );
    }
    checkExpired();
    const interval = setInterval(checkExpired, 60_000);
    return () => clearInterval(interval);
  }, []);

  function resetForm() { setFormData(EMPTY_FORM); setEditingCampaign(null); }

  function openDetail(c: Campaign) { setSelectedCampaign(c); setIsDetailOpen(true); }

  function openCreateForm() { resetForm(); setIsFormOpen(true); }

  function createCampaign(data: CampaignFormData, asDraft = false) {
    const today  = new Date().toISOString().split("T")[0];
    const status: CampaignStatus = asDraft
      ? "draft"
      : data.recurrence === "scheduled" && data.startDate && data.startDate > today
      ? "scheduled"
      : "active";

    const newCampaign: Campaign = {
      id:            `cmp-${Date.now()}`,
      title:         data.title,
      subject:       data.subject,
      description:   data.description,
      channels:      data.channels,
      template:      data.template,
      recurrence:    data.recurrence,
      recurringDays: data.recurringDays,
      promotion:     data.promotion,
      imageUrl:      data.imageUrl,
      startDate:     data.startDate,
      endDate:       data.endDate,
      status,
      createdAt:     today,
      recipients:    0,
    };
    setCampaigns((prev) => [newCampaign, ...prev]);
    setIsFormOpen(false);
    resetForm();
  }

  function updateCampaign(id: string, data: Partial<Campaign>) {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
  }

  function stopCampaign(id: string) {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status: "ended" } : c)));
  }

  /**
   * Fixed: respect startDate when sending a draft.
   * If the draft has a future startDate, move it to "scheduled" rather than "active".
   */
  function sendCampaign(id: string) {
    const today = new Date().toISOString().split("T")[0];
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const isScheduledInFuture =
          c.recurrence === "scheduled" && c.startDate && c.startDate > today;
        return { ...c, status: isScheduledInFuture ? "scheduled" : "active" };
      })
    );
  }

  return (
    <CampaignContext.Provider value={{
      campaigns, selectedCampaign, isFormOpen, isDetailOpen, editingCampaign, formData,
      setSelectedCampaign, setIsFormOpen, setIsDetailOpen, setEditingCampaign, setFormData,
      createCampaign, updateCampaign, stopCampaign, sendCampaign, openDetail, openCreateForm, resetForm,
    }}>
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaigns = () => {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error("useCampaigns must be used within CampaignProvider");
  return ctx;
};