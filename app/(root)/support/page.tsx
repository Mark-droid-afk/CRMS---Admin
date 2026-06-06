"use client";

import { useSearchParams } from "next/navigation";
import ViewSupport from "@/pages/ViewSupport";

const Page = () => {
  const params = useSearchParams();
  const customerId     = params?.get("customerId");
  const conversationId = params?.get("conversation");

  return (
    <ViewSupport
      initialCustomerId={customerId ? Number(customerId) : undefined}
      initialConversationId={conversationId ?? undefined}
    />
  );
};

export default Page;