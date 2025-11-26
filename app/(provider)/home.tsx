import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProviderHomeScreen() {
  return <TabWebView role={UserRole.PROVIDER} path="/home" />;
}
