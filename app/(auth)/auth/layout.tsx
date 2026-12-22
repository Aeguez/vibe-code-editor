import React from "react";

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="flex justify-center items-center min-h-dvh flex-col bg-zinc-900 px-4 py-6">
      {children}
    </main>
  );
};

export default AuthLayout;
