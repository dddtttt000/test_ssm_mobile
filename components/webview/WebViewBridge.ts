/**
 * WebView Bridge - 양방향 통신 타입 및 유틸리티
 */

import { RefObject } from 'react';
import { WebView } from 'react-native-webview';

// ============================================
// 웹 → 네이티브 메시지 타입
// ============================================

/** 브릿지 콜 메시지 (로그인 관련) */
export interface BridgeCallMessage {
  type: 'BRIDGE_CALL';
  method: 'savelogin' | 'offlogin' | 'autologin';
  params: {
    loginid?: string;
    passwd?: string;
  };
  callback?: string;
  callId?: string;
}

/** 네비게이션 메시지 (UI 제어) */
export interface NavigationMessage {
  type: 'NAVIGATION';
  action:
    | 'SET_TITLE'
    | 'SET_BACK_BUTTON'
    | 'UPDATE_BADGE'
    | 'SHOW_HEADER'
    | 'HIDE_HEADER'
    | 'SET_HEADER'
    | 'NAVIGATE_TO_TAB'
    | 'SHOW_ALERT'
    | 'SHARE';
  payload: NavigationPayload;
}

/** SET_HEADER 페이로드 */
export interface SetHeaderPayload {
  title?: string;
  showBackButton?: boolean;
  backgroundColor?: string;
  titleColor?: string;
  rightActions?: { icon: string; action: string }[];
}

export type NavigationPayload =
  | { title: string } // SET_TITLE
  | { visible: boolean; callback?: string } // SET_BACK_BUTTON
  | { tabIndex: number; count: number } // UPDATE_BADGE
  | { tabIndex: number } // NAVIGATE_TO_TAB
  | { title: string; message: string; buttons?: AlertButton[] } // SHOW_ALERT
  | { title?: string; message: string; url?: string } // SHARE
  | SetHeaderPayload; // SET_HEADER

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
}

/** 콘솔 로그 메시지 */
export interface ConsoleLogMessage {
  type: 'CONSOLE_LOG';
  level: 'log' | 'warn' | 'error';
  args: string[];
}

/** 브릿지 준비 완료 메시지 */
export interface BridgeReadyMessage {
  type: 'BRIDGE_READY';
  platform: 'ios' | 'android';
  timestamp: number;
}

export type WebToNativeMessage =
  | BridgeCallMessage
  | NavigationMessage
  | ConsoleLogMessage
  | BridgeReadyMessage;

// ============================================
// 네이티브 → 웹 이벤트 타입
// ============================================

export type NativeToWebEvent =
  | 'TAB_CHANGED'
  | 'BACK_PRESSED'
  | 'REFRESH'
  | 'HEADER_ACTION'
  | 'PUSH_RECEIVED'
  | 'ALERT_RESPONSE';

export interface NativeToWebMessage {
  event: NativeToWebEvent;
  payload: object;
}

// ============================================
// 유틸리티 함수
// ============================================

/**
 * 웹으로 이벤트 전송
 */
export function sendToWeb(
  webViewRef: RefObject<WebView | null>,
  event: NativeToWebEvent,
  payload: object = {},
) {
  const script = `
    window.onNativeMessage &&
    window.onNativeMessage(${JSON.stringify({ event, payload })});
    true;
  `;
  webViewRef.current?.injectJavaScript(script);
}

/**
 * 브릿지 초기화 스크립트 생성
 */
export function createBridgeScript(platform: 'ios' | 'android'): string {
  const isIOS = platform === 'ios';

  return `
    (function() {
      // 줌 비활성화
      var meta = document.querySelector('meta[name="viewport"]');
      if (meta) {
        meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
      } else {
        meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
        document.head.appendChild(meta);
      }

      // Console intercept
      (function() {
        var originalConsole = {
          log: console.log,
          warn: console.warn,
          error: console.error
        };

        ['log', 'warn', 'error'].forEach(function(level) {
          console[level] = function() {
            originalConsole[level].apply(console, arguments);
            try {
              var args = Array.prototype.slice.call(arguments).map(function(arg) {
                if (typeof arg === 'object') {
                  try { return JSON.stringify(arg); }
                  catch (e) { return String(arg); }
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

      var callIdCounter = 0;
      function generateCallId() {
        return 'call_' + (++callIdCounter) + '_' + Date.now();
      }

      var isIOS = ${isIOS};
      console.log('[Bridge] Platform:', isIOS ? 'iOS' : 'Android');

      // ============================================
      // Native Bridge API (웹앱에서 사용)
      // ============================================
      window.nativeBridge = {
        // 헤더 타이틀 설정
        setTitle: function(title) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SET_TITLE',
            payload: { title: title }
          }));
        },

        // 뒤로가기 버튼 설정
        setBackButton: function(visible, callback) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SET_BACK_BUTTON',
            payload: { visible: visible, callback: callback }
          }));
        },

        // 탭 뱃지 업데이트
        updateBadge: function(tabIndex, count) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'UPDATE_BADGE',
            payload: { tabIndex: tabIndex, count: count }
          }));
        },

        // 헤더 표시
        showHeader: function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SHOW_HEADER',
            payload: {}
          }));
        },

        // 헤더 숨김
        hideHeader: function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'HIDE_HEADER',
            payload: {}
          }));
        },

        // 헤더 설정 (통합)
        setHeader: function(options) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SET_HEADER',
            payload: options || {}
          }));
        },

        // 특정 탭으로 이동
        navigateToTab: function(tabIndex) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'NAVIGATE_TO_TAB',
            payload: { tabIndex: tabIndex }
          }));
        },

        // 알럿 표시
        showAlert: function(title, message, buttons) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SHOW_ALERT',
            payload: { title: title, message: message, buttons: buttons }
          }));
        },

        // 공유 기능
        share: function(title, message, url) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'NAVIGATION',
            action: 'SHARE',
            payload: { title: title, message: message, url: url }
          }));
        },

        // React Native 환경 여부
        isReactNative: true,
        platform: isIOS ? 'ios' : 'android'
      };

      // 전역 플래그 설정
      window.IS_REACT_NATIVE = true;
      window.PLATFORM = isIOS ? 'ios' : 'android';

      console.log('✅ [Bridge] window.nativeBridge initialized');

      // ============================================
      // 기존 브릿지 호환성 (Android)
      // ============================================
      if (!isIOS) {
        window.android = {
          savelogin: function(loginid, passwd, callback) {
            console.log('[Bridge] android.savelogin called:', loginid);
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'BRIDGE_CALL',
              method: 'savelogin',
              params: { loginid: loginid, passwd: passwd },
              callback: callback,
              callId: generateCallId()
            }));
          },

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
        console.log('[Bridge] window.android initialized');
      }

      // ============================================
      // 기존 브릿지 호환성 (iOS)
      // ============================================
      if (isIOS) {
        if (!window.webkit) {
          window.webkit = { messageHandlers: {} };
        }
        if (!window.webkit.messageHandlers) {
          window.webkit.messageHandlers = {};
        }

        window.webkit.messageHandlers.soonseeme = {
          postMessage: function(jsonString) {
            console.log('[Bridge] webkit.messageHandlers.soonseeme.postMessage called');
            try {
              var message;
              if (typeof jsonString === 'string') {
                if (!jsonString || jsonString.trim() === '') return;
                message = JSON.parse(jsonString);
              } else if (typeof jsonString === 'object' && jsonString !== null) {
                message = jsonString;
              } else {
                return;
              }

              var method = message.action || message.func;
              if (!method) return;

              var loginMethods = ['savelogin', 'autologin', 'offlogin'];
              if (loginMethods.indexOf(method) === -1) {
                console.log('[Bridge] Method "' + method + '" is not a login operation, skipping');
                return;
              }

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
            }
          }
        };
        console.log('[Bridge] window.webkit.messageHandlers.soonseeme initialized');
      }

      // 브릿지 초기화 완료 신호
      console.log('[Bridge] Initialization complete, sending BRIDGE_READY signal');
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'BRIDGE_READY',
        platform: isIOS ? 'ios' : 'android',
        timestamp: Date.now()
      }));
    })();
    true;
  `;
}
