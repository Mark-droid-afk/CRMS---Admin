"use client";

import { AuthLayout, Backdrop } from "@r3b2p/uilib";

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <Backdrop />
      <AuthLayout>
        {children}
      </AuthLayout>
    </>
  );
};

export default RootLayout;