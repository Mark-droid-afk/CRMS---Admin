"use client";

import { useSearchParams } from "next/navigation";
import ViewSupport from "@/pages/ViewSupport";

const Page = () => {
  const params = useSearchParams();
  const customerId = params?.get("customerId");

  return (
    <ViewSupport
      initialCustomerId={customerId ? Number(customerId) : undefined}
    />
  );
};

export default Page;