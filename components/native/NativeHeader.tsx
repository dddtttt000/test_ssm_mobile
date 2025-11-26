/**
 * NativeHeader - 네이티브 헤더 컴포넌트
 * 탭 네비게이션용 커스텀 헤더
 */

// TODO: 추후 동적 헤더 기능 개발 시 활성화
// import FontAwesome from '@expo/vector-icons/FontAwesome';
import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
// TODO: 추후 동적 헤더 기능 개발 시 활성화
// import { Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SsmLogo } from '@/components/icons/SsmLogo';
import { HEADER_STYLE } from '@/constants/tabs';
// TODO: 추후 동적 헤더 기능 개발 시 활성화
// import { HeaderAction, useNavigationStore } from '@/stores/navigationStore';

// TODO: 추후 동적 헤더 기능 개발 시 활성화
// interface NativeHeaderProps {
//   /** 헤더 타이틀 (showLogo가 true면 무시됨) - store.header.title이 없을 때 기본값 */
//   title?: string;
//   /** 로고 표시 여부 */
//   showLogo?: boolean;
//   /** 뒤로가기 버튼 표시 여부 (store.header.showBackButton이 없을 때 fallback) */
//   showBackButton?: boolean;
//   /** 뒤로가기 핸들러 (없으면 store의 onBackPress 사용) */
//   onBackPress?: () => void;
//   /** 우측 액션 버튼들 */
//   rightActions?: HeaderAction[];
//   /** 배경색 */
//   backgroundColor?: string;
//   /** 타이틀 색상 */
//   titleColor?: string;
// }

// TODO: 추후 동적 헤더 기능 개발 시 props 복원
// export function NativeHeader({
//   title,
//   showLogo = false,
//   showBackButton,
//   onBackPress,
//   rightActions,
//   backgroundColor,
//   titleColor,
// }: NativeHeaderProps) {
export function NativeHeader() {
  const insets = useSafeAreaInsets();

  // TODO: 추후 동적 헤더 기능 개발 시 활성화
  // const header = useNavigationStore((state) => state.header);
  // const canGoBack = useNavigationStore((state) => state.canGoBack);
  // const storeOnBackPress = useNavigationStore((state) => state.onBackPress);

  // TODO: 추후 동적 헤더 기능 개발 시 활성화
  // Store > Props 우선순위로 값 결정 (웹앱에서 동적으로 변경 가능하도록)
  // 단, showLogo가 true면 타이틀 대신 로고 표시
  // const displayTitle = header.title || title;
  // 뒤로가기 버튼: store 값 우선, props는 fallback (웹앱이 명시적으로 제어)
  // const displayBackButton = header.showBackButton ?? showBackButton ?? false;
  // const displayRightActions = rightActions ?? header.rightActions;
  // const displayBackgroundColor =
  //   backgroundColor ?? header.backgroundColor ?? HEADER_STYLE.backgroundColor;
  // const displayTitleColor = titleColor ?? header.titleColor ?? HEADER_STYLE.titleColor;

  // const handleBackPress = () => {
  //   if (onBackPress) {
  //     onBackPress();
  //   } else if (storeOnBackPress) {
  //     storeOnBackPress();
  //   }
  // };

  // const handleActionPress = (action: HeaderAction) => {
  //   if (action.onPress) {
  //     action.onPress();
  //   }
  // };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          backgroundColor: HEADER_STYLE.backgroundColor,
        },
      ]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor={HEADER_STYLE.backgroundColor}
        translucent={Platform.OS === 'android'}
      />
      <View style={styles.headerContent}>
        {/* 홈 헤더 고정: 로고 왼쪽 정렬 */}
        <View style={styles.logoSection}>
          <SsmLogo width={80} height={26} />
        </View>
        <View style={styles.rightSection}>{/* TODO: 추후 우측 액션 버튼 구현 */}</View>
      </View>

      {/* TODO: 추후 동적 헤더 기능 개발 시 활성화
      <View style={styles.headerContent}>
        {showLogo ? (
          // 홈 탭: 로고 왼쪽 정렬
          <>
            <View style={styles.logoSection}>
              <SsmLogo width={80} height={26} />
            </View>
            <View style={styles.rightSection}>
              {displayRightActions?.map((action, index) => (
                <Pressable
                  key={`${action.action}-${index}`}
                  onPress={() => handleActionPress(action)}
                  style={styles.actionButton}
                  hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                >
                  <FontAwesome
                    name={action.icon as React.ComponentProps<typeof FontAwesome>['name']}
                    size={22}
                    color={displayTitleColor}
                  />
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          // 일반 탭: 뒤로가기 버튼 + 중앙 타이틀 + 우측 액션
          <>
            <View style={styles.leftSection}>
              {displayBackButton && (
                <Pressable
                  onPress={handleBackPress}
                  style={styles.backButton}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <FontAwesome name="chevron-left" size={20} color={HEADER_STYLE.backButtonColor} />
                </Pressable>
              )}
            </View>
            <View style={styles.centerSection}>
              <Text
                style={[styles.title, { color: displayTitleColor }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {displayTitle}
              </Text>
            </View>
            <View style={styles.rightSection}>
              {displayRightActions?.map((action, index) => (
                <Pressable
                  key={`${action.action}-${index}`}
                  onPress={() => handleActionPress(action)}
                  style={styles.actionButton}
                  hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                >
                  <FontAwesome
                    name={action.icon as React.ComponentProps<typeof FontAwesome>['name']}
                    size={22}
                    color={displayTitleColor}
                  />
                </Pressable>
              ))}
            </View>
          </>
        )}
      </View>
      */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // borderBottomWidth: HEADER_STYLE.borderBottomWidth,
    // borderBottomColor: HEADER_STYLE.borderBottomColor,
  },
  headerContent: {
    height: HEADER_STYLE.height,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  leftSection: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  logoSection: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSection: {
    width: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  actionButton: {
    padding: 4,
  },
});

export default NativeHeader;
