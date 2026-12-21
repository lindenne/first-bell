"use client";

import { createContext, useContext, type ReactNode } from "react";

type BrandName = "navy";

const BrandContext = createContext<BrandName | undefined>(undefined);

interface BrandScopeProps {
  children: ReactNode;
  className?: string;
}

/** Applies the navy brand to a screen and to every dialog opened from it. */
export function BrandScope({ children, className }: BrandScopeProps) {
  return (
    <BrandContext.Provider value="navy">
      <div data-brand="navy" className={className}>
        {children}
      </div>
    </BrandContext.Provider>
  );
}

// Dialogs render outside the page tree, so they read the brand from context.
export function useBrandName(): BrandName | undefined {
  return useContext(BrandContext);
}
