/**
 * TabWebView - 탭 네비게이션용 WebView 컴포넌트
 * 각 탭에서 특정 경로의 웹페이지를 로드
 */

import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getWebViewConfig } from '@/config/webview.config';
import { UserRole } from '@/constants/roles';
import { useNavigationStore } from '@/stores/navigationStore';
import * as Linking from 'expo-linking';
import { useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';

import {
  createBridgeScript,
  NativeToWebEvent,
  NavigationMessage,
  SetHeaderPayload,
} from './WebViewBridge';

interface TabWebViewProps {
  role: UserRole;
  path: string; // '/home', '/monitoring', '/community' 등
}

export const TabWebView: React.FC<TabWebViewProps> = ({ role, path }) => {
  const webViewRef = useRef<WebView>(null);
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [bridgeReady, setBridgeReady] = useState(false);
  const config = getWebViewConfig(role);

  // Zustand store
  const setBadge = useNavigationStore((state) => state.setBadge);
  const setHeader = useNavigationStore((state) => state.setHeader);
  const setCanGoBack = useNavigationStore((state) => state.setCanGoBack);
  const setOnBackPress = useNavigationStore((state) => state.setOnBackPress);

  // 탭 URL = 베이스 URL + 경로
  const tabUrl = `${config.url}${path}`;

  // 브릿지 타임아웃 관리
  const bridgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCallsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  /**
   * 웹으로 이벤트 전송
   */
  const sendToWeb = useCallback((event: NativeToWebEvent, payload: object = {}) => {
    const script = `
      window.onNativeMessage &&
      window.onNativeMessage(${JSON.stringify({ event, payload })});
      true;
    `;
    webViewRef.current?.injectJavaScript(script);
  }, []);

  /**
   * 네비게이션 메시지 처리 (웹 → 네이티브)
   */
  const handleNavigationMessage = useCallback(
    (message: NavigationMessage) => {
      const { action, payload } = message;

      switch (action) {
        case 'SET_TITLE': {
          const { title } = payload as { title: string };
          setHeader({ title });
          break;
        }

        case 'SET_BACK_BUTTON': {
          const { visible } = payload as { visible: boolean };
          setHeader({ showBackButton: visible });
          break;
        }

        case 'SHOW_HEADER':
          navigation.setOptions({ headerShown: true });
          break;

        case 'HIDE_HEADER':
          navigation.setOptions({ headerShown: false });
          break;

        case 'SHOW_ALERT': {
          const {
            title,
            message: alertMessage,
            buttons,
          } = payload as {
            title: string;
            message: string;
            buttons?: { text: string; style?: 'default' | 'cancel' | 'destructive' }[];
          };
          Alert.alert(
            title,
            alertMessage,
            buttons?.map((btn) => ({
              text: btn.text,
              style: btn.style,
              onPress: () => sendToWeb('ALERT_RESPONSE', { button: btn.text }),
            })) || [{ text: '확인' }],
          );
          break;
        }

        case 'SHARE': {
          const {
            title: shareTitle,
            message: shareMessage,
            url,
          } = payload as {
            title?: string;
            message: string;
            url?: string;
          };
          Share.share({
            title: shareTitle,
            message: shareMessage,
            url,
          });
          break;
        }

        case 'UPDATE_BADGE': {
          const { tabIndex, count } = payload as { tabIndex: number; count: number };
          setBadge(tabIndex, count);
          break;
        }

        case 'SET_HEADER': {
          const headerPayload = payload as SetHeaderPayload;
          setHeader({
            title: headerPayload.title,
            showBackButton: headerPayload.showBackButton,
            backgroundColor: headerPayload.backgroundColor,
            titleColor: headerPayload.titleColor,
            rightActions: headerPayload.rightActions?.map((action) => ({
              icon: action.icon,
              action: action.action,
              onPress: () => sendToWeb('HEADER_ACTION', { action: action.action }),
            })),
          });
          break;
        }

        default:
          console.log('[TabWebView] Unknown navigation action:', action);
      }
    },
    [navigation, sendToWeb, setBadge, setHeader],
  );

  /**
   * 브릿지 콜 처리 (로그인 관련)
   */
  const handleBridgeCall = useCallback(
    async (message: { method: string; params: object; callback?: string; callId?: string }) => {
      const { method, params, callback, callId } = message;

      console.log(`[Bridge Native] Received call: ${method}`, params);

      // 타임아웃 설정 (5초)
      const timeoutId = setTimeout(() => {
        console.error(`[Bridge Native] Timeout for ${method} after 5s`);
        sendCallbackToWeb(callback, { result: '1' });
        if (callId) pendingCallsRef.current.delete(callId);
      }, 5000);

      if (callId) {
        pendingCallsRef.current.set(callId, timeoutId);
      }

      try {
        switch (method) {
          case 'savelogin': {
            const { loginid, passwd } = params as { loginid: string; passwd: string };
            console.log(`[Bridge Native] Saving login for: ${loginid}`);

            let previousLoginInfo = null;
            try {
              const { getAutoLoginInfo } = await import('@/utils/auth');
              previousLoginInfo = await getAutoLoginInfo();
            } catch (backupError) {
              console.warn('[Bridge Native] Could not backup previous login info:', backupError);
            }

            try {
              const { saveLogin } = await import('@/utils/auth');
              await saveLogin(loginid, passwd);
              console.log('[Bridge Native] Login saved successfully');
              sendCallbackToWeb(callback, { result: '0' });
            } catch (saveError) {
              console.error('[Bridge Native] Save error:', saveError);
              if (previousLoginInfo?.loginId && previousLoginInfo?.password) {
                try {
                  const { saveLogin } = await import('@/utils/auth');
                  await saveLogin(previousLoginInfo.loginId, previousLoginInfo.password);
                } catch (rollbackError) {
                  console.error('[Bridge Native] Rollback failed:', rollbackError);
                }
              }
              sendCallbackToWeb(callback, { result: '1' });
            }
            break;
          }

          case 'offlogin': {
            console.log('[Bridge Native] Clearing auto login');
            const { clearAutoLogin } = await import('@/utils/auth');
            await clearAutoLogin();
            sendCallbackToWeb(callback, { result: '0' });
            break;
          }

          case 'autologin': {
            console.log('[Bridge Native] Getting auto login info');
            const { getAutoLoginInfo } = await import('@/utils/auth');
            const loginInfo = await getAutoLoginInfo();
            sendCallbackToWeb(callback, {
              loginId: loginInfo.loginId || '',
              password: loginInfo.password || '',
            });
            break;
          }

          default:
            console.warn(`[Bridge Native] Unknown method: ${method}`);
            sendCallbackToWeb(callback, { result: '1' });
        }
      } catch (error) {
        console.error(`[Bridge Native] Error handling ${method}:`, error);
        sendCallbackToWeb(callback, { result: '1' });
      } finally {
        if (callId && pendingCallsRef.current.has(callId)) {
          clearTimeout(pendingCallsRef.current.get(callId));
          pendingCallsRef.current.delete(callId);
        }
      }
    },
    [],
  );

  /**
   * 웹으로 콜백 전송
   */
  const sendCallbackToWeb = (
    callbackString: string | undefined,
    data: { result?: string; loginId?: string; password?: string },
  ) => {
    if (!callbackString) return;

    let script = callbackString;

    if (data.loginId !== undefined && data.password !== undefined) {
      script = script
        .replace('$1', JSON.stringify(data.loginId))
        .replace('$2', JSON.stringify(data.password));
    } else if (data.result !== undefined) {
      if (script.includes('$1')) {
        script = script.replace('$1', JSON.stringify(data.result));
      } else {
        script = script.replace(/\(\)/, `(${JSON.stringify(data.result)})`);
      }
    }

    const executeScript = `
      (function() {
        try {
          ${script};
        } catch (error) {
          console.error('[Bridge Web] Callback error:', error);
        }
      })();
      true;
    `;

    webViewRef.current?.injectJavaScript(executeScript);
  };

  /**
   * WebView 메시지 핸들러
   */
  const handleMessage = useCallback(
    async (event: WebViewMessageEvent) => {
      try {
        const message = JSON.parse(event.nativeEvent.data);

        // 브릿지 준비 완료 신호
        if (message.type === 'BRIDGE_READY') {
          console.log('[TabWebView] Bridge initialized');
          setBridgeReady(true);
          if (bridgeTimeoutRef.current) {
            clearTimeout(bridgeTimeoutRef.current);
            bridgeTimeoutRef.current = null;
          }
          return;
        }

        // 콘솔 로그 처리
        if (message.type === 'CONSOLE_LOG') {
          const { level, args } = message;
          const logPrefix = '[WebView Console]';
          switch (level) {
            case 'log':
              console.log(logPrefix, ...args);
              break;
            case 'warn':
              console.warn(logPrefix, ...args);
              break;
            case 'error':
              console.error(logPrefix, ...args);
              break;
          }
          return;
        }

        // 네비게이션 메시지
        if (message.type === 'NAVIGATION') {
          handleNavigationMessage(message as NavigationMessage);
          return;
        }

        // 브릿지 호출 (로그인 관련)
        if (message.type === 'BRIDGE_CALL') {
          await handleBridgeCall(message);
          return;
        }

        console.log('[TabWebView] Unknown message:', message);
      } catch (error) {
        console.error('[TabWebView] Message parse error:', error);
      }
    },
    [handleNavigationMessage, handleBridgeCall],
  );

  const handleLoadStart = () => {
    setLoading(true);
    setBridgeReady(false);
  };

  const handleLoadEnd = () => {
    setLoading(false);

    bridgeTimeoutRef.current = setTimeout(() => {
      if (!bridgeReady) {
        console.warn('[TabWebView] Bridge initialization timeout');
      }
    }, 5000);
  };

  const handleError = (syntheticEvent: {
    nativeEvent: { code?: number; description?: string };
  }) => {
    const { nativeEvent } = syntheticEvent;
    console.error('[TabWebView Error]', nativeEvent);
    setLoading(false);
    setBridgeReady(false);
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    if (!navState.loading) {
      setLoading(false);
    }
    // canGoBack 상태 업데이트
    setCanGoBack(navState.canGoBack ?? false);
  };

  /**
   * 뒤로가기 핸들러 설정
   */
  useEffect(() => {
    const handleBackPress = () => {
      if (webViewRef.current) {
        webViewRef.current.goBack();
      }
    };
    setOnBackPress(handleBackPress);

    return () => {
      setOnBackPress(null);
    };
  }, [setOnBackPress]);

  /**
   * 외부 URL 처리
   */
  const handleShouldStartLoadWithRequest = (request: { url: string }) => {
    const { url } = request;

    const allowedUrlPatterns = [/^https?:\/\//i, /^about:blank$/i, /^data:/i, /^blob:/i];

    if (allowedUrlPatterns.some((pattern) => pattern.test(url))) {
      return true;
    }

    const externalUrlPatterns = [
      /^sktpass:/i,
      /^ktauth:/i,
      /^upluscert:/i,
      /^kakaotalk:/i,
      /^kakaolink:/i,
      /^naversearchapp:/i,
      /^fb:/i,
      /^tel:/i,
      /^mailto:/i,
      /^sms:/i,
    ];

    if (externalUrlPatterns.some((pattern) => pattern.test(url))) {
      Linking.openURL(url).catch((err) => {
        console.error('[TabWebView] Failed to open external URL:', err);
      });
      return false;
    }

    return true;
  };

  // 브릿지 스크립트
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const injectedJavaScript = createBridgeScript(platform);

  // 페이지 로드 전 스크립트 (줌 비활성화)
  const injectedJavaScriptBeforeContentLoaded = `
    (function() {
      var meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
      document.head.appendChild(meta);

      document.addEventListener('gesturestart', function(e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('gesturechange', function(e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('gestureend', function(e) { e.preventDefault(); }, { passive: false });

      var lastTouchEnd = 0;
      document.addEventListener('touchend', function(e) {
        var now = Date.now();
        if (now - lastTouchEnd <= 300) {
          e.preventDefault();
        }
        lastTouchEnd = now;
      }, { passive: false });
    })();
    true;
  `;

  // 탭 전환 시 웹에 알림
  useEffect(() => {
    if (bridgeReady) {
      sendToWeb('TAB_CHANGED', { path, role });
    }
  }, [bridgeReady, path, role, sendToWeb]);

  return (
    <View style={[styles.container]}>
      <WebView
        ref={webViewRef}
        source={{ uri: tabUrl }}
        onMessage={handleMessage}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onNavigationStateChange={handleNavigationStateChange}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
        injectedJavaScript={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        incognito={false}
        cacheEnabled={config.cacheEnabled}
        cacheMode={config.cacheMode}
        androidLayerType="hardware"
        mixedContentMode="compatibility"
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        scalesPageToFit={false}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        setSupportMultipleWindows={false}
        startInLoadingState={true}
        style={styles.webview}
        originWhitelist={['*']}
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
    backgroundColor: '#FFFFFF',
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

export default TabWebView;
