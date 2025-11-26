import TabWebView from '@/components/webview/TabWebView';
import { UserRole } from '@/constants/roles';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function WebViewScreen() {
  const params = useLocalSearchParams<{ role: UserRole }>();
  const role = params.role || UserRole.PROTECTOR;
  const navigation = useNavigation();
  const [currentUrl, setCurrentUrl] = useState<string>('');

  // Role에 따른 색상
  const roleColors = {
    [UserRole.PROTECTOR]: {
      backgroundColor: '#ffffff', // 보호자
      tintColor: '#424242',
    },
    [UserRole.PROVIDER]: {
      backgroundColor: '#FFF4F7', // 공급자
      tintColor: '#424242',
    },
  };

  console.log(currentUrl);

  const colors = roleColors[role];

  // URL에 따라 배경색 결정
  const getBackgroundColor = (url: string): string => {
    // 특정 URL에서 다른 배경색 사용
    try {
      const urlObj = new URL(url);

      // 예: 로그인 페이지는 흰색
      if (urlObj.pathname.includes('/login') || urlObj.pathname.includes('/signin')) {
        return '#ffffff';
      }

      // 기본값은 role에 따른 색상
      return colors.backgroundColor;
    } catch {
      return colors.backgroundColor;
    }
  };

  // URL에 따라 헤더를 숨길지 결정
  const shouldHideHeader = (url: string): boolean => {
    // 특정 URL 패턴에서 헤더 숨김
    // 예: 로그인 완료 후 메인 화면, 특정 페이지 등
    const hideHeaderPaths = [
      '/home',
      '/blog',
      '/mypage',
      '/monitoring',
      '/community',
      '/myjournal',
      '/schedule',
      '/idsearch',
      '/pwsearch',
      '/quires',
      '/quires',
      '/mall',
    ];

    try {
      const urlObj = new URL(url);
      return hideHeaderPaths.some((path) => urlObj.pathname.includes(path));
    } catch {
      return false;
    }
  };

  // URL 변경 핸들러
  const handleNavigationStateChange = (url: string) => {
    setCurrentUrl(url);
  };

  // 헤더 색상 및 표시 설정
  // useLayoutEffect(() => {
  //   navigation.setOptions({
  //     headerShown: !shouldHideHeader(currentUrl),
  //     headerStyle: {
  //       backgroundColor: colors.backgroundColor,
  //     },
  //     headerTintColor: colors.tintColor,
  //     headerBackTitleStyle: {
  //       fontSize: 16,
  //     },
  //     headerShadowVisible: false, // 헤더 하단 경계선 제거
  //   });
  // }, [role, navigation, colors, currentUrl]);

  // 헤더가 보이면 top SafeArea는 헤더가 처리하므로 제외
  // bottom SafeArea는 웹앱에서 CSS env(safe-area-inset-bottom)로 처리
  // const safeAreaEdges = shouldHideHeader(currentUrl) ? ['top'] : [];

  return (
    <SafeAreaProvider
      style={[styles.container, { backgroundColor: getBackgroundColor(currentUrl) }]}
      // edges={['top', 'bottom']}
    >
      {/* <RoleBasedWebView role={role} onNavigationStateChange={handleNavigationStateChange} /> */}
      <TabWebView role={UserRole.PROTECTOR} path={''} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
