import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProtectorCommunityScreen() {
  return <TabWebView role={UserRole.PROTECTOR} path="/community" />;
}
