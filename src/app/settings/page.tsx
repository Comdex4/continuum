import type { Metadata } from "next";
import { currentUserId, getSettings } from "@/lib/server/user";
import { providerStatus } from "@/lib/ai/server";
import { SettingsView } from "@/components/settings/SettingsView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const userId = await currentUserId();
  const [settings, providers] = await Promise.all([getSettings(userId), providerStatus(userId)]);
  return <SettingsView initialSettings={settings} initialProviders={providers} secretConfigured={!!process.env.CONTINUUM_SECRET} />;
}
