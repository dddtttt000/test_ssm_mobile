import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getWebViewConfig } from '@/config/webview.config';
import { UserRole } from '@/constants/roles';
import * as Linking from 'expo-linking';
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';

interface RoleBasedWebViewProps {
  role: UserRole;
  onMessage?: (message: any) => void;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: any) => void;
  onNavigationStateChange?: (url: string) => void;
}

export const RoleBasedWebView: React.FC<RoleBasedWebViewProps> = ({
  role,
  onMessage,
  onLoadStart,
  onLoadEnd,
  onError,
  onNavigationStateChange,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [bridgeReady, setBridgeReady] = useState(false);
  const config = getWebViewConfig(role);

  // 브릿지 타임아웃 관리
  const bridgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCallsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);

      // 브릿지 준비 완료 신호
      if (message.type === 'BRIDGE_READY') {
        console.log('[Bridge Native] Bridge initialized successfully');
        setBridgeReady(true);
        // 타임아웃 취소
        if (bridgeTimeoutRef.current) {
          clearTimeout(bridgeTimeoutRef.current);
          bridgeTimeoutRef.current = null;
        }
        return;
      }

      // WebView 콘솔 로그 처리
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
            // 에러 객체가 있는 경우 상세 정보 출력
            if (args.length > 0) {
              try {
                const errorDetails = args.map((arg: unknown) => {
                  if (arg && typeof arg === 'object') {
                    return JSON.stringify(arg, Object.getOwnPropertyNames(arg), 2);
                  }
                  return arg;
                });
                if (errorDetails.some((detail: unknown) => detail && detail !== '{}')) {
                  console.error('[WebView Console] Error details:', errorDetails);
                }
              } catch (stringifyError) {
                console.error('[WebView Console] Could not stringify error:', stringifyError);
              }
            }
            break;
          default:
            console.log(logPrefix, ...args);
        }
        return; // 콘솔 로그는 여기서 처리 종료
      }

      console.log('[WebView Message]', message);

      // 브릿지 메시지 처리
      if (message.type === 'BRIDGE_CALL') {
        await handleBridgeCall(message);
      }

      onMessage?.(message);
    } catch (error) {
      console.error('[WebView Message Error]', error);
    }
  };

  const handleBridgeCall = async (message: any) => {
    const { method, params, callback, callId } = message;

    console.log(`[Bridge Native] Received call: ${method}`, params);

    // 타임아웃 설정 (5초)
    const timeoutId = setTimeout(() => {
      console.error(`[Bridge Native] Timeout for ${method} after 5s`);
      sendCallbackToWeb(callback, { result: '1' });
      pendingCallsRef.current.delete(callId);
    }, 5000);

    if (callId) {
      pendingCallsRef.current.set(callId, timeoutId);
    }

    try {
      switch (method) {
        case 'savelogin': {
          const { loginid, passwd } = params;
          console.log(`[Bridge Native] Saving login for: ${loginid}`);

          // 현재 저장된 정보 백업 (롤백용)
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
            console.error('[Bridge Native] Save error, attempting rollback:', saveError);
            // 롤백 시도
            if (previousLoginInfo?.loginId && previousLoginInfo?.password) {
              try {
                const { saveLogin } = await import('@/utils/auth');
                await saveLogin(previousLoginInfo.loginId, previousLoginInfo.password);
                console.log('[Bridge Native] Rollback successful');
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
          console.log('[Bridge Native] Auto login cleared');
          sendCallbackToWeb(callback, { result: '0' });
          break;
        }

        case 'autologin': {
          console.log('[Bridge Native] Getting auto login info');
          const { getAutoLoginInfo } = await import('@/utils/auth');
          const loginInfo = await getAutoLoginInfo();
          console.log('[Bridge Native] Auto login info:', loginInfo);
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
      // 타임아웃 정리
      if (callId && pendingCallsRef.current.has(callId)) {
        clearTimeout(pendingCallsRef.current.get(callId));
        pendingCallsRef.current.delete(callId);
      }
    }
  };

  /**
   * 웹으로 콜백 전송
   * - 문자열 콜백 처리: "functionName($1, $2)" 형태를 실제 값으로 치환
   * - 기존 Android Native 앱과 동일한 방식
   */
  const sendCallbackToWeb = (
    callbackString: string | undefined,
    data: { result?: string; loginId?: string; password?: string },
  ) => {
    if (!callbackString) {
      console.warn('[Bridge Native] No callback provided');
      return;
    }

    console.log(`[Bridge Native] Sending callback: ${callbackString}`, data);

    let script = callbackString;

    // $1, $2 등을 실제 값으로 치환
    if (data.loginId !== undefined && data.password !== undefined) {
      // autologin 콜백: functionName($1, $2)
      script = script
        .replace('$1', JSON.stringify(data.loginId))
        .replace('$2', JSON.stringify(data.password));
    } else if (data.result !== undefined) {
      // savelogin/offlogin 콜백: functionName()
      // result를 파라미터로 전달하는 경우도 있음: functionName($1)
      if (script.includes('$1')) {
        script = script.replace('$1', JSON.stringify(data.result));
      } else {
        // 파라미터 없는 콜백의 경우 ()를 (result)로 변경
        script = script.replace(/\(\)/, `(${JSON.stringify(data.result)})`);
      }
    }

    // JavaScript 실행
    const executeScript = `
      (function() {
        try {
          console.log('[Bridge Web] Executing callback: ${script}');
          ${script};
          console.log('[Bridge Web] Callback executed successfully');
        } catch (error) {
          console.error('[Bridge Web] Callback execution error:', error);
        }
      })();
      true;
    `;

    webViewRef.current?.injectJavaScript(executeScript);
  };

  const handleLoadStart = () => {
    console.log('[WebView] Load started');
    setLoading(true);
    setBridgeReady(false);
    onLoadStart?.();
  };

  const handleLoadEnd = () => {
    console.log('[WebView] Load ended, hiding loading overlay');
    setLoading(false);
    onLoadEnd?.();

    // 브릿지 초기화 타임아웃 설정 (5초)
    bridgeTimeoutRef.current = setTimeout(() => {
      if (!bridgeReady) {
        console.warn('[Bridge Native] Bridge initialization timeout after 5s');
        // 타임아웃 후에도 계속 진행 (웹뷰는 사용 가능)
      }
    }, 5000);
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.error('[WebView Error]', nativeEvent);
    setLoading(false);
    setBridgeReady(false);

    // 네트워크 오류 처리
    if (nativeEvent.code === -6 || nativeEvent.description?.includes('ERR_CONNECTION_REFUSED')) {
      console.error('[WebView] Network connection failed - cannot reach server');
    } else if (
      nativeEvent.code === -2 ||
      nativeEvent.description?.includes('ERR_NAME_NOT_RESOLVED')
    ) {
      console.error('[WebView] DNS resolution failed - invalid URL');
    } else if (nativeEvent.code === -8 || nativeEvent.description?.includes('ERR_TIMED_OUT')) {
      console.error('[WebView] Connection timeout - server not responding');
    }

    onError?.(nativeEvent);
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    console.log('[WebView Navigation]', navState.url);
    console.log('[WebView] canGoBack:', navState.canGoBack, 'canGoForward:', navState.canGoForward);
    console.log('[WebView] navState.loading:', navState.loading);

    // navState.loading이 false가 되면 항상 로딩 오버레이 숨김
    if (!navState.loading) {
      console.log('[WebView] Navigation completed, hiding loading overlay');
      setLoading(false);
      onNavigationStateChange?.(navState.url);
    }
  };

  /**
   * 특정 URL 로드 여부 결정 (iOS/Android)
   * 외부 앱 링크나 특정 프로토콜은 시스템으로 위임
   */
  const handleShouldStartLoadWithRequest = (request: { url: string }) => {
    const { url } = request;
    console.log('[WebView] Should load:', url);

    // WebView 내에서 허용할 URL (우선 체크)
    const allowedUrlPatterns = [
      /^https?:\/\//i, // 일반 http/https URL
      /^about:blank$/i, // 빈 페이지
      /^data:/i, // data URL
      /^blob:/i, // blob URL
    ];

    // 허용된 URL이면 WebView에서 로드
    if (allowedUrlPatterns.some((pattern) => pattern.test(url))) {
      return true;
    }

    // 외부 앱으로 열어야 하는 URL 패턴들 (커스텀 스킴)
    const externalUrlPatterns = [
      // 통신사 본인인증 앱 딥링크
      /^sktpass:/i,
      /^ktauth:/i,
      /^upluscert:/i,
      // 소셜 앱 딥링크
      /^kakaotalk:/i,
      /^kakaolink:/i,
      /^naversearchapp:/i,
      /^fb:/i,
      // 기타 앱 딥링크
      /^tel:/i,
      /^mailto:/i,
      /^sms:/i,
    ];

    // 외부 앱 URL인지 확인
    const isExternalUrl = externalUrlPatterns.some((pattern) => pattern.test(url));

    if (isExternalUrl) {
      console.log('[WebView] Opening external app:', url);

      // 시스템으로 위임
      Linking.openURL(url).catch((err) => {
        console.error('[WebView] Failed to open external URL:', err);
      });

      return false;
    }

    // 알 수 없는 스킴은 로그만 남기고 허용 (안전한 기본값)
    console.warn('[WebView] Unknown URL scheme, allowing:', url);
    return true;
  };

  /**
   * WebView에 브릿지 스크립트 주입
   */
  const injectedJavaScript = `
    (function() {
      // 줌 비활성화 (iOS/Android 공통)
      var meta = document.querySelector('meta[name="viewport"]');
      if (meta) {
        meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
      } else {
        meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
        document.head.appendChild(meta);
      }

      // Console intercept: WebView의 console을 가로채서 React Native로 전달
      (function() {
        const originalConsole = {
          log: console.log,
          warn: console.warn,
          error: console.error
        };

        ['log', 'warn', 'error'].forEach(function(level) {
          console[level] = function() {
            // 원래 console 함수 호출 (WebView 내부 콘솔에도 출력)
            originalConsole[level].apply(console, arguments);

            // React Native로 전송
            try {
              var args = Array.prototype.slice.call(arguments).map(function(arg) {
                if (typeof arg === 'object') {
                  try {
                    return JSON.stringify(arg);
                  } catch (e) {
                    return String(arg);
                  }
                }
                return String(arg);
              });

              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'CONSOLE_LOG',
                level: level,
                args: args
              }));
            } catch (e) {
              originalConsole.error('[Console Intercept Error]', e);
            }
          };
        });
      })();

      console.log('[Bridge] Starting initialization...');

      // 고유 Call ID 생성 함수
      var callIdCounter = 0;
      function generateCallId() {
        return 'call_' + (++callIdCounter) + '_' + Date.now();
      }

      // 플랫폼 감지
      var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      console.log('[Bridge] Platform detected:', isIOS ? 'iOS' : 'Android');

      // window.android 브릿지 생성 (Android만)
      if (!isIOS) {
        window.android = {
        /**
         * 로그인 정보 저장
         * @param {string} loginid - 사용자 ID
         * @param {string} passwd - 비밀번호
         * @param {string} callback - 콜백 함수 문자열 (예: "callbackName()")
         */
        savelogin: function(loginid, passwd, callback) {
          console.log('[Bridge] android.savelogin called:', loginid);
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BRIDGE_CALL',
            method: 'savelogin',
            params: { loginid, passwd },
            callback: callback,
            callId: generateCallId()
          }));
        },

        /**
         * 자동 로그인 해제
         * @param {string} callback - 콜백 함수 문자열 (예: "callbackName()")
         */
        offlogin: function(callback) {
          console.log('[Bridge] android.offlogin called');
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BRIDGE_CALL',
            method: 'offlogin',
            params: {},
            callback: callback,
            callId: generateCallId()
          }));
        },

        /**
         * 자동 로그인 정보 조회
         * @param {string} callback - 콜백 함수 문자열 (예: "callbackName($1, $2)")
         */
        autologin: function(callback) {
          console.log('[Bridge] android.autologin called');
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'BRIDGE_CALL',
            method: 'autologin',
            params: {},
            callback: callback,
            callId: generateCallId()
          }));
        }
        };

        console.log('[Bridge] window.android initialized successfully');
        console.log('[Bridge] Available methods:', Object.keys(window.android));
      } else {
        console.log('[Bridge] Skipping window.android (iOS platform)');
      }

      // window.webkit 브릿지 생성 (iOS 호환성)
      if (isIOS) {
        // iOS에서는 네이티브 webkit이 존재하므로 messageHandlers에 추가
        if (!window.webkit) {
          window.webkit = { messageHandlers: {} };
        }
        if (!window.webkit.messageHandlers) {
          window.webkit.messageHandlers = {};
        }

        // soonseeme 핸들러 추가
        window.webkit.messageHandlers.soonseeme = {
          /**
           * iOS에서 사용하는 postMessage
           * @param {string|object} jsonString - JSON 문자열 또는 객체 형태의 메시지
           */
          postMessage: function(jsonString) {
            console.log('[Bridge] webkit.messageHandlers.soonseeme.postMessage called');
            console.log('[Bridge] Received parameter type:', typeof jsonString);
            console.log('[Bridge] Received parameter:', jsonString);

            try {
              // Handle different input types defensively
              var message;

              if (typeof jsonString === 'string') {
                // Standard case: JSON string
                if (!jsonString || jsonString.trim() === '') {
                  console.error('[Bridge] Empty string received');
                  return;
                }
                message = JSON.parse(jsonString);
              } else if (typeof jsonString === 'object' && jsonString !== null) {
                // Handle if already an object (some web apps may pass objects directly)
                console.log('[Bridge] Received object directly (not JSON string)');
                message = jsonString;
              } else if (jsonString === undefined || jsonString === null) {
                console.error('[Bridge] Undefined or null parameter received');
                return;
              } else {
                console.error('[Bridge] Invalid parameter type:', typeof jsonString);
                return;
              }

              console.log('[Bridge] Parsed iOS message:', message);

              // Determine method name: prefer 'action' for login operations, fallback to 'func' for other features
              var method = message.action || message.func;

              if (!method) {
                console.error('[Bridge] Missing required "action" or "func" field in message:', message);
                return;
              }

              console.log('[Bridge] Processing method:', method);

              // Handle login-related methods only (savelogin, autologin, offlogin)
              var loginMethods = ['savelogin', 'autologin', 'offlogin'];
              if (loginMethods.indexOf(method) === -1) {
                // Not a login method - ignore silently (other native features not yet implemented)
                console.log('[Bridge] Method "' + method + '" is not a login operation, skipping');
                return;
              }

              // iOS 메시지 형식을 React Native 형식으로 변환
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'BRIDGE_CALL',
                method: method,
                params: {
                  loginid: message.loginid,
                  passwd: message.passwd
                },
                callback: message.callback,
                callId: generateCallId()
              }));
            } catch (error) {
              console.error('[Bridge] iOS message parsing error:', error);
              console.error('[Bridge] Failed to parse:', jsonString);
              console.error('[Bridge] Error details:', error.message, error.stack);
            }
          }
        };
        console.log('[Bridge] window.webkit.messageHandlers.soonseeme initialized successfully');
      } else {
        console.log('[Bridge] Skipping window.webkit (Android platform)');
      }

      // 브릿지 초기화 완료 신호 전송
      console.log('[Bridge] Initialization complete, sending BRIDGE_READY signal');
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'BRIDGE_READY',
        platform: isIOS ? 'ios' : 'android',
        timestamp: Date.now()
      }));
    })();
    true; // 필수: 스크립트 실행 성공 반환
  `;

  // 페이지 로드 전에 실행되는 스크립트 (줌 비활성화)
  const injectedJavaScriptBeforeContentLoaded = `
    (function() {
      // viewport meta 태그 설정 (페이지 로드 전)
      var meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
      document.head.appendChild(meta);

      // 터치 줌 이벤트 차단
      document.addEventListener('gesturestart', function(e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('gesturechange', function(e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('gestureend', function(e) { e.preventDefault(); }, { passive: false });

      // 더블탭 줌 방지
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

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: config.url }}
        onMessage={handleMessage}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onNavigationStateChange={handleNavigationStateChange}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        // 브릿지 스크립트 주입
        injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
        injectedJavaScript={injectedJavaScript}
        // JavaScript 활성화
        javaScriptEnabled={true}
        domStorageEnabled={true}
        // 쿠키 및 세션 관리
        sharedCookiesEnabled={true} // iOS: 시스템 쿠키 저장소 공유
        thirdPartyCookiesEnabled={true} // Android: 서드파티 쿠키 허용
        incognito={false} // 쿠키 및 세션 영구 저장 (incognito 모드 비활성화)
        // 캐싱 설정
        cacheEnabled={config.cacheEnabled}
        cacheMode={config.cacheMode}
        // 성능 최적화 (Android)
        androidLayerType="hardware"
        // 보안 설정
        mixedContentMode="compatibility"
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        // 줌 비활성화
        scalesPageToFit={false} // Android: 페이지 스케일 비활성화
        setBuiltInZoomControls={false} // Android: 줌 컨트롤 비활성화
        setDisplayZoomControls={false} // Android: 줌 컨트롤 UI 숨김
        // Android onShouldStartLoadWithRequest 이슈 해결
        setSupportMultipleWindows={false}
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
