import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getWebViewConfig } from '@/config/webview.config';
import { UserRole } from '@/constants/roles';
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';

interface RoleBasedWebViewProps {
  role: UserRole;
  onMessage?: (message: any) => void;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: any) => void;
}

export const RoleBasedWebView: React.FC<RoleBasedWebViewProps> = ({
  role,
  onMessage,
  onLoadStart,
  onLoadEnd,
  onError,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const config = getWebViewConfig(role);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      console.log('[WebView Message]', message);
      onMessage?.(message);
    } catch (error) {
      console.error('[WebView Message Error]', error);
    }
  };

  const handleLoadStart = () => {
    setLoading(true);
    onLoadStart?.();
  };

  const handleLoadEnd = () => {
    setLoading(false);
    onLoadEnd?.();
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.error('[WebView Error]', nativeEvent);
    setLoading(false);
    onError?.(nativeEvent);
  };

  /**
   * Native → WebView 메시지 전송
   * TODO: WebView 브릿지 구현 시 사용
   */
  // const sendMessageToWeb = (message: any) => {
  //   const messageString = JSON.stringify(message);
  //   webViewRef.current?.postMessage(messageString);
  // };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: config.url }}
        onMessage={handleMessage}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        // JavaScript 활성화
        javaScriptEnabled={true}
        domStorageEnabled={true}
        // 캐싱 설정
        cacheEnabled={config.cacheEnabled}
        cacheMode={config.cacheMode}
        // 성능 최적화 (Android)
        androidLayerType="hardware"
        // 보안 설정
        mixedContentMode="compatibility"
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        // 기타 설정
        startInLoadingState={true}
        style={styles.webview}
      />
      {loading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner message="페이지 로딩 중..." />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    zIndex: 999,
  },
});

export default RoleBasedWebView;
