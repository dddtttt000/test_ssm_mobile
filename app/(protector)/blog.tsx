import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProtectorBlogScreen() {
  return <TabWebView role={UserRole.PROTECTOR} path="/blog" />;
}
