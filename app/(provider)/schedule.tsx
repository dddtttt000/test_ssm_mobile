import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProviderScheduleScreen() {
  return <TabWebView role={UserRole.PROVIDER} path="/schedule" />;
}
