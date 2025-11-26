import { Button } from '@/components/native/Button';
import { UserRole } from '@/constants/roles';
import { router, Href } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const handleRoleSelect = (role: UserRole) => {
    // 역할에 따라 해당 탭 그룹으로 이동
    if (role === UserRole.PROTECTOR) {
      router.replace('/(protector)/home' as Href);
    } else {
      router.replace('/(provider)/home' as Href);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>역할을 선택해주세요</Text>
        <Text style={styles.subtitle}>어떤 서비스를 이용하시겠습니까?</Text>

        <View style={styles.buttonContainer}>
          <Button
            title="보호자"
            onPress={() => handleRoleSelect(UserRole.PROTECTOR)}
            variant="primary"
            size="lg"
          />
          <Button
            title="공급자"
            onPress={() => handleRoleSelect(UserRole.PROVIDER)}
            variant="secondary"
            size="lg"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1A1A1A',
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 48,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
});
