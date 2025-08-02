
"use client"

import { AppProvider } from "@/context/app-context"

export function RootProvider({ children }: { children: React.ReactNode }) {
    return <AppProvider>{children}</AppProvider>
}
