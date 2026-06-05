"use client";

import { useRouter } from "next/navigation";
import ViewCustomers from "@/pages/ViewCustomers";

const Page = () => {
  const router = useRouter();

  return (
    <ViewCustomers
        onNavigateToSupport={(customerId) => {
          router.push(`/support?customerId=${customerId}`);
        }}
      />
  );
};

export default Page;