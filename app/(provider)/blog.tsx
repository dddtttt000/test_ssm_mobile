import { TabWebView } from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import React from 'react';

export default function ProviderBlogScreen() {
  return <TabWebView role={UserRole.PROVIDER} path="/blog" />;
}
