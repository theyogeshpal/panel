import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { authService } from '../services/authService';

export default function LoginScreen() {
  const router = useRouter();

  // Empty fields by default (no auto-fill)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(() => String(Math.floor(1000 + Math.random() * 9000)));
  const [captchaInput, setCaptchaInput] = useState('');

  const refreshCaptcha = () => {
    setCaptchaCode(String(Math.floor(1000 + Math.random() * 9000)));
    setCaptchaInput('');
  };
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Employee OTP Verification State
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpUserId, setOtpUserId] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);

  const handleLogin = async () => {
    const cleanUser = username.trim();
    const cleanPass = password.trim();

    if (!cleanUser) {
      setErrorMessage('Please enter your username or email address.');
      return;
    }
    if (!cleanPass) {
      setErrorMessage('Please enter your password.');
      return;
    }
    if (captchaInput.trim() !== captchaCode) {
      setErrorMessage('Invalid security captcha. Please try again.');
      refreshCaptcha();
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const result = await authService.login(cleanUser, cleanPass);

      if (result.success) {
        if (result.requiresOtp) {
          setOtpUserId(result.userId);
          setMaskedEmail(result.maskedEmail || 'your registered email');
          setOtpCode('');
          setOtpStep(true);
          setSuccessMessage(result.message || 'Verification code sent to your email.');
        } else {
          setSuccessMessage('Login successful! Redirecting to dashboard...');
          setTimeout(() => {
            router.replace('/');
          }, 150);
        }
      } else {
        setErrorMessage(result.message || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Could not connect to authentication service.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otpCode.trim();
    if (cleanOtp.length !== 6) {
      setErrorMessage('Please enter the 6-digit verification code.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const result = await authService.verifyOtp(otpUserId, cleanOtp);
      if (result.success) {
        setSuccessMessage('OTP verified! Redirecting to dashboard...');
        setTimeout(() => {
          router.replace('/');
        }, 150);
      } else {
        setErrorMessage(result.message || 'Invalid verification code.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Could not verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpUserId || resendLoading) return;
    setErrorMessage('');
    setSuccessMessage('');
    setResendLoading(true);

    try {
      const result = await authService.resendOtp(otpUserId);
      if (result.success) {
        setSuccessMessage(result.message || 'A new verification code has been sent.');
      } else {
        setErrorMessage(result.message || 'Failed to resend OTP.');
      }
    } catch (err) {
      setErrorMessage('Could not resend OTP.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1E1B4B" />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Top Decorative Header Area matching Reference Pattern */}
          <LinearGradient
            colors={['#1E1B4B', '#312E81', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.topBackdrop}
          >
            {/* Background circular glow accents */}
            <View style={styles.decorCircleTopRight} />
            <View style={styles.decorCircleBottomLeft} />

            <View style={styles.topContent}>
              <View style={styles.brandingRow}>
                <View style={styles.logoBadge}>
                  <Image
                    source={require('../../assets/logo.png')}
                    style={styles.logoImage}
                    resizeMode="contain"
                  />
                </View>
                <View>
                  <Text style={styles.institutionTag}>VCSG UUHF BHARAR</Text>
                  <Text style={styles.institutionSub}>Enterprise Administration</Text>
                </View>
              </View>

              {/* Big Bold Greeting as in Reference Image */}
              <Text style={styles.bigGreeting}>Hello</Text>
              <Text style={styles.greetingSub}>Welcome Back!</Text>
            </View>
          </LinearGradient>

          {/* Overlapping Main Login Card matching Reference Image Shape */}
          <View style={styles.cardContainer}>
            <View style={styles.loginCard}>
              <Text style={styles.cardTitle}>{otpStep ? 'Verify Email OTP' : 'Login Account'}</Text>
              <Text style={styles.cardSubtitle}>
                {otpStep
                  ? `Enter the 6-digit verification code sent to ${maskedEmail}.`
                  : 'Enter your administrative or employee credentials to access the portal.'}
              </Text>

              {/* Error Alert */}
              {Boolean(errorMessage) && (
                <View style={styles.errorAlert}>
                  <Ionicons name="alert-circle" size={18} color="#EF4444" />
                  <Text style={styles.errorAlertText}>{errorMessage}</Text>
                </View>
              )}

              {/* Success Alert */}
              {Boolean(successMessage) && (
                <View style={styles.successAlert}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <Text style={styles.successAlertText}>{successMessage}</Text>
                </View>
              )}

              {!otpStep && (
                <>
                  {/* Input 1: UID / Username / Email */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>UID / Email</Text>
                    <View style={styles.pillInputWrapper}>
                      <TextInput
                        style={styles.pillTextInput}
                        value={username}
                        onChangeText={(val) => {
                          setUsername(val);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="Enter your UID or Email"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!loading}
                      />
                      <View style={styles.rightIconSlot}>
                        <Feather name="user" size={18} color="#64748B" />
                      </View>
                    </View>
                  </View>

                  {/* Input 2: Password */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Password</Text>
                    <View style={styles.pillInputWrapper}>
                      <TextInput
                        style={styles.pillTextInput}
                        value={password}
                        onChangeText={(val) => {
                          setPassword(val);
                          if (errorMessage) setErrorMessage('');
                        }}
                        placeholder="••••••••••••"
                        placeholderTextColor="#94A3B8"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!loading}
                        onSubmitEditing={handleLogin}
                      />
                      <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        style={styles.rightIconSlot}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        activeOpacity={0.7}
                      >
                        <Feather
                          name={showPassword ? 'eye' : 'lock'}
                          size={18}
                          color="#64748B"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Input 3: Human Verification (Security Captcha) */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Human Verification (Security Captcha)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, minWidth: 96, alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, fontWeight: '800', letterSpacing: 4, color: '#0F172A' }}>
                          {captchaCode}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={refreshCaptcha}
                        style={{ backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', borderRadius: 12, padding: 11 }}
                      >
                        <Feather name="refresh-cw" size={16} color="#4F46E5" />
                      </TouchableOpacity>
                      <View style={[styles.pillInputWrapper, { flex: 1 }]}>
                        <TextInput
                          style={styles.pillTextInput}
                          value={captchaInput}
                          onChangeText={(val) => {
                            setCaptchaInput(val);
                            if (errorMessage) setErrorMessage('');
                          }}
                          placeholder="Enter captcha"
                          placeholderTextColor="#94A3B8"
                          keyboardType="number-pad"
                          maxLength={4}
                        />
                      </View>
                    </View>
                  </View>

                  {/* Row below inputs: Save Password on Left & Forgot Password on Right */}
                  <View style={styles.optionsRow}>
                    <TouchableOpacity
                      style={styles.savePasswordOption}
                      onPress={() => setRememberMe(!rememberMe)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.circleCheck, rememberMe && styles.circleCheckActive]}>
                        {rememberMe ? (
                          <Ionicons name="checkmark-circle" size={19} color="#10B981" />
                        ) : (
                          <View style={styles.circleEmpty} />
                        )}
                      </View>
                      <Text style={styles.savePasswordText}>Save Password</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setErrorMessage('For administrative credential recovery, contact the UUHF Systems Desk.')}
                    >
                      <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {otpStep ? (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>6-Digit OTP Code</Text>
                    <View style={styles.pillInputWrapper}>
                      <TextInput
                        style={[styles.pillTextInput, { letterSpacing: 6, fontWeight: '800', fontSize: 18 }]}
                        placeholder="• • • • • •"
                        placeholderTextColor="#94A3B8"
                        value={otpCode}
                        onChangeText={(text) => {
                          setOtpCode(text.replace(/[^0-9]/g, '').slice(0, 6));
                          if (errorMessage) setErrorMessage('');
                        }}
                        keyboardType="number-pad"
                        maxLength={6}
                        editable={!loading}
                      />
                    </View>
                  </View>

                  <View style={styles.optionsRow}>
                    <TouchableOpacity
                      onPress={() => {
                        setOtpStep(false);
                        setOtpCode('');
                        setErrorMessage('');
                        setSuccessMessage('');
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.forgotPasswordText}>← Back to Login</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleResendOtp}
                      disabled={resendLoading}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.forgotPasswordText}>
                        {resendLoading ? 'Sending...' : 'Resend OTP'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                    onPress={handleVerifyOtp}
                    disabled={loading}
                    activeOpacity={0.88}
                  >
                    <LinearGradient
                      colors={loading ? ['#64748B', '#475569'] : ['#4F46E5', '#4338CA']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.loginButtonGradient}
                    >
                      {loading ? (
                        <View style={styles.loadingRow}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                          <Text style={styles.loginButtonText}>Verifying...</Text>
                        </View>
                      ) : (
                        <Text style={styles.loginButtonText}>Verify & Login</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Dummy Credentials Quick Pill */}
                  <TouchableOpacity
                    style={styles.dummyPill}
                    onPress={() => {
                      setUsername('admin');
                      setPassword('Uuhf@2026');
                      setCaptchaInput(captchaCode);
                      setErrorMessage('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="key" size={13} color="#4F46E5" />
                    <Text style={styles.dummyPillText}>
                      Dummy Admin: <Text style={{ fontWeight: '800', color: '#312E81' }}>admin / Uuhf@2026</Text> (Tap to fill)
                    </Text>
                  </TouchableOpacity>

                  {/* Dummy Employee Credentials Quick Pill */}
                  <TouchableOpacity
                    style={[styles.dummyPill, { marginTop: 8, backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                    onPress={() => {
                      setUsername('employee');
                      setPassword('Emp@2026');
                      setCaptchaInput(captchaCode);
                      setErrorMessage('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="user" size={13} color="#059669" />
                    <Text style={[styles.dummyPillText, { color: '#065F46' }]}>
                      Dummy Employee: <Text style={{ fontWeight: '800', color: '#047857' }}>employee / Emp@2026</Text> (OTP: 123456)
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  {/* Full Rounded Pill Button: "Login Account" matching reference */}
                  <TouchableOpacity
                    style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                    onPress={handleLogin}
                    disabled={loading}
                    activeOpacity={0.88}
                  >
                    <LinearGradient
                      colors={loading ? ['#64748B', '#475569'] : ['#4F46E5', '#4338CA']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.loginButtonGradient}
                    >
                      {loading ? (
                        <View style={styles.loadingRow}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                          <Text style={styles.loginButtonText}>Authenticating...</Text>
                        </View>
                      ) : (
                        <Text style={styles.loginButtonText}>Login Account</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Dummy Credentials Quick Pill */}
                  <TouchableOpacity
                    style={styles.dummyPill}
                    onPress={() => {
                      setUsername('admin');
                      setPassword('Uuhf@2026');
                      setCaptchaInput(captchaCode);
                      setErrorMessage('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="key" size={13} color="#4F46E5" />
                    <Text style={styles.dummyPillText}>
                      Dummy Admin: <Text style={{ fontWeight: '800', color: '#312E81' }}>admin / Uuhf@2026</Text> (Tap to fill)
                    </Text>
                  </TouchableOpacity>

                  {/* Dummy Employee Credentials Quick Pill */}
                  <TouchableOpacity
                    style={[styles.dummyPill, { marginTop: 8, backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                    onPress={() => {
                      setUsername('employee');
                      setPassword('Emp@2026');
                      setCaptchaInput(captchaCode);
                      setErrorMessage('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="user" size={13} color="#059669" />
                    <Text style={[styles.dummyPillText, { color: '#065F46' }]}>
                      Dummy Employee: <Text style={{ fontWeight: '800', color: '#047857' }}>employee / Emp@2026</Text> (OTP: 123456)
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {/* Bottom text below button matching reference "Create New Account" slot */}
              <View style={styles.bottomLinkContainer}>
                <Text style={styles.portalBadgeText}>
                  UUHF HRMS Enterprise Portal • Administrator Console
                </Text>
              </View>
            </View>
          </View>

          {/* Institutional Copyright Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerNote}>
              © {new Date().getFullYear()} Veer Chandra Singh Garhwali Uttarakhand University of Horticulture & Forestry
            </Text>
            <Text style={styles.footerBuild}>Build v2.4.0 (Enterprise Mobile App)</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  // Top Banner
  topBackdrop: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingHorizontal: 24,
    paddingBottom: 72,
    position: 'relative',
    overflow: 'hidden',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  decorCircleTopRight: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  decorCircleBottomLeft: {
    position: 'absolute',
    bottom: -50,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  topContent: {
    zIndex: 1,
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  institutionTag: {
    color: '#E0E7FF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  institutionSub: {
    color: '#C7D2FE',
    fontSize: 11,
    fontWeight: '500',
  },
  bigGreeting: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  greetingSub: {
    fontSize: 20,
    fontWeight: '600',
    color: '#E0E7FF',
    marginTop: 2,
  },

  // Overlapping White Card
  cardContainer: {
    marginTop: -42,
    paddingHorizontal: 20,
    zIndex: 2,
  },
  loginCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 24,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 6,
    marginBottom: 22,
    paddingHorizontal: 8,
  },

  // Alerts
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  errorAlertText: {
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '500',
    lineHeight: 16,
  },
  successAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  successAlertText: {
    flex: 1,
    fontSize: 12,
    color: '#059669',
    fontWeight: '500',
    lineHeight: 16,
  },

  // Pill Form Fields
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
    marginLeft: 4,
  },
  pillInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 50,
    paddingLeft: 18,
    paddingRight: 14,
  },
  pillTextInput: {
    flex: 1,
    color: '#0F172A',
    fontSize: 14,
    height: '100%',
  },
  rightIconSlot: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Options Row
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  savePasswordOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  circleCheck: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleCheckActive: {},
  circleEmpty: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  savePasswordText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  forgotPasswordText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4F46E5',
  },

  // Submit Button
  loginButton: {
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  loginButtonDisabled: {
    opacity: 0.75,
  },
  loginButtonGradient: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dummyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginTop: 14,
    alignSelf: 'center',
  },
  dummyPillText: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '500',
  },

  // Link / Badge below button
  bottomLinkContainer: {
    alignItems: 'center',
    marginTop: 18,
  },
  portalBadgeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Page Footer
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
  },
  footerNote: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
  footerBuild: {
    fontSize: 10,
    color: '#CBD5E1',
    fontWeight: '600',
    marginTop: 4,
  },
});
