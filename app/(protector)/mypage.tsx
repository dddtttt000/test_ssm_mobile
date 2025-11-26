import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProtectorMyPageScreen() {
  return <TabWebView role={UserRole.PROTECTOR} path="/mypage" />;
}
