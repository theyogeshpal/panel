import React, { useEffect, useState, useRef } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { authService } from '../services/authService';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const lastRedirectRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    // Initialize session from storage
    authService.init().then(() => {
      if (isMounted) {
        setIsAuthenticated(authService.isAuthenticated());
        setIsReady(true);
      }
    });

    // Subscribe to auth state updates
    const unsubscribe = authService.subscribe(() => {
      if (!isMounted) return;
      setIsAuthenticated(authService.isAuthenticated());
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Reset redirect lock when auth state changes
  useEffect(() => {
    lastRedirectRef.current = null;
  }, [isAuthenticated]);

  // Safe deferred auth guard - only triggers when navigation container is 100% ready
  useEffect(() => {
    if (!isReady || !rootNavigationState?.key) return;

    const timer = setTimeout(() => {
      const currentTopSegment = segments && segments.length > 0 ? segments[0] : null;

      if (!isAuthenticated) {
        // Not authenticated: if not already on login screen, redirect to login
        if (currentTopSegment !== 'login' && lastRedirectRef.current !== '/login') {
          lastRedirectRef.current = '/login';
          router.replace('/login');
        }
      } else {
        // Authenticated: if currently on login screen, redirect to dashboard
        if (currentTopSegment === 'login' && lastRedirectRef.current !== '/') {
          lastRedirectRef.current = '/';
          router.replace('/');
        }
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isReady, rootNavigationState?.key, isAuthenticated, segments ? segments[0] : null]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0F172A' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="announcements"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/employees/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/profile-approvals/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/university-directory/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/employees/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/college-admin/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/addon-employees/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/addon-employees/retired"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="staff/addon-employees/import"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="admin-noc/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="customize-setting/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="organization/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="training-master/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="award-master/index"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen name="authority/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="attestation-approval/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="appraisal-report/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="character-certificate/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="service-records/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="attendance/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="seniority/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="payroll/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="logistic-demand/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="attendance-reports/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="establishment-reports/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="leave-reports/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="cas-iqac-report/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="job-extension/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="probation/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="view-records/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="payroll-report/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="leave-approval/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
        <Stack.Screen name="protection/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
      </Stack>

      {/* Non-destructive splash overlay while checking AsyncStorage & Navigation Tree */}
      {(!isReady || !rootNavigationState?.key) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Initializing UUHF HRMS Console...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
    gap: 16,
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },
});
