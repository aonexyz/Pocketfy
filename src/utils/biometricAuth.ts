/**
 * Native WebAuthn Platform Authenticator (Android BiometricPrompt / iOS LocalAuthentication)
 * Strictly uses the device's native OS biometric prompt and real enrolled fingerprints.
 */

declare global {
  interface Window {
    __pocketfyBiometricPromptActive?: boolean;
    AndroidBiometric?: {
      isAvailable?: () => boolean | Promise<boolean>;
      authenticate?: (reason?: string) => boolean | Promise<boolean>;
    };
  }
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function randomChallenge(length = 32): ArrayBuffer {
  const arr = new Uint8Array(new ArrayBuffer(length));
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr.buffer;
}

export interface BiometricAvailability {
  available: boolean;
  reason?: 'unsupported' | 'not_enrolled_or_unavailable';
  message?: string;
}

export async function checkNativeBiometricAvailability(): Promise<BiometricAvailability> {
  if (typeof window === 'undefined') {
    return {
      available: false,
      reason: 'unsupported',
      message: 'Fingerprint authentication is not available on this device.',
    };
  }

  // Support native Android WebView biometric bridge if present
  if (window.AndroidBiometric?.isAvailable) {
    try {
      const ok = await window.AndroidBiometric.isAvailable();
      if (ok) return { available: true };
    } catch {
      // fall through to WebAuthn
    }
  }

  if (
    typeof window.PublicKeyCredential === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.credentials
  ) {
    return {
      available: false,
      reason: 'unsupported',
      message:
        'Fingerprint authentication is not available on this device or no fingerprints are enrolled.',
    };
  }

  try {
    const isPlatformAvailable =
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!isPlatformAvailable) {
      return {
        available: false,
        reason: 'not_enrolled_or_unavailable',
        message:
          'No fingerprints are enrolled or biometrics are not supported. Please check your device settings.',
      };
    }
    return { available: true };
  } catch {
    return {
      available: false,
      reason: 'unsupported',
      message:
        'Fingerprint authentication is not available on this device.',
    };
  }
}

export interface BiometricActionResult {
  success: boolean;
  credentialId?: string;
  errorType?: 'unavailable' | 'not_enrolled' | 'cancelled' | 'error';
  message?: string;
}

export async function enrollNativeBiometric(
  userName = 'Pocketfy User',
  existingCredentialId?: string
): Promise<BiometricActionResult> {
  if (typeof window !== 'undefined' && window.AndroidBiometric?.authenticate) {
    try {
      window.__pocketfyBiometricPromptActive = true;
      const ok = await window.AndroidBiometric.authenticate(
        'Authenticate with your fingerprint to enable Fingerprint Lock'
      );
      window.__pocketfyBiometricPromptActive = false;
      if (ok) {
        return {
          success: true,
          credentialId: existingCredentialId || 'native_android_biometric',
        };
      }
      return {
        success: false,
        errorType: 'cancelled',
      };
    } catch {
      window.__pocketfyBiometricPromptActive = false;
    }
  }

  const availability = await checkNativeBiometricAvailability();
  if (!availability.available) {
    return {
      success: false,
      errorType:
        availability.reason === 'not_enrolled_or_unavailable'
          ? 'not_enrolled'
          : 'unavailable',
      message:
        availability.message ||
        'No fingerprints are enrolled or biometrics are not supported. Please check your device settings.',
    };
  }

  // If a credential was already registered on this device, try verifying with it first via native BiometricPrompt
  if (existingCredentialId && existingCredentialId !== 'native_android_biometric') {
    const verifyRes = await authenticateWithNativeBiometric(existingCredentialId);
    if (verifyRes.success) {
      return {
        success: true,
        credentialId: verifyRes.credentialId || existingCredentialId,
      };
    }
    if (verifyRes.errorType === 'cancelled') {
      return {
        success: false,
        errorType: 'cancelled',
      };
    }
  }

  const startedAt = Date.now();
  try {
    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = true;
    }
    const userId = randomChallenge(16);
    const challenge = randomChallenge(32);

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Pocketfy',
        },
        user: {
          id: userId,
          name: userName.toLowerCase().replace(/\s+/g, '') || 'user',
          displayName: userName || 'Pocketfy User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = false;
    }

    if (!credential) {
      return {
        success: false,
        errorType: 'cancelled',
      };
    }

    return {
      success: true,
      credentialId: bufferToBase64Url(credential.rawId),
    };
  } catch (err: unknown) {
    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = false;
    }
    const elapsedMs = Date.now() - startedAt;
    const errorName = err instanceof Error ? err.name : '';

    if (errorName === 'AbortError') {
      return {
        success: false,
        errorType: 'cancelled',
      };
    }

    if (errorName === 'NotAllowedError') {
      // If the prompt was open and the user dismissed/cancelled it (>= 350ms), treat as user cancellation without warning
      if (elapsedMs >= 350) {
        return {
          success: false,
          errorType: 'cancelled',
        };
      }
      return {
        success: false,
        errorType: 'not_enrolled',
        message:
          'No fingerprints are enrolled or biometric access is blocked. Please check your device settings.',
      };
    }

    if (errorName === 'NotStateError' || errorName === 'InvalidStateError') {
      return {
        success: false,
        errorType: 'not_enrolled',
        message:
          'Please enroll a fingerprint in your device settings first.',
      };
    }

    if (errorName === 'NotSupportedError' || errorName === 'SecurityError') {
      return {
        success: false,
        errorType: 'unavailable',
        message:
          'Fingerprint authentication is not supported in this environment or no fingerprints are enrolled.',
      };
    }

    return {
      success: false,
      errorType: 'unavailable',
      message:
        'No fingerprints are enrolled or biometrics are not available. Please check your device settings.',
    };
  }
}

export async function authenticateWithNativeBiometric(
  credentialId?: string
): Promise<BiometricActionResult> {
  if (typeof window !== 'undefined' && window.AndroidBiometric?.authenticate) {
    try {
      window.__pocketfyBiometricPromptActive = true;
      const ok = await window.AndroidBiometric.authenticate(
        'Unlock Pocketfy with your fingerprint'
      );
      window.__pocketfyBiometricPromptActive = false;
      if (ok) {
        return {
          success: true,
          credentialId: credentialId || 'native_android_biometric',
        };
      }
      return {
        success: false,
        errorType: 'cancelled',
      };
    } catch {
      window.__pocketfyBiometricPromptActive = false;
    }
  }

  const availability = await checkNativeBiometricAvailability();
  if (!availability.available) {
    return {
      success: false,
      errorType: 'unavailable',
      message:
        availability.message ||
        'Fingerprint authentication is not available on this device.',
    };
  }

  const startedAt = Date.now();
  try {
    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = true;
    }
    const challenge = randomChallenge(32);
    const publicKeyOptions: PublicKeyCredentialRequestOptions = {
      challenge,
      userVerification: 'required',
      timeout: 60000,
    };

    if (credentialId && credentialId !== 'native_android_biometric') {
      try {
        publicKeyOptions.allowCredentials = [
          {
            id: base64UrlToBuffer(credentialId),
            type: 'public-key',
            transports: ['internal'],
          },
        ];
      } catch {
        // fallback to discoverable platform credentials
      }
    }

    const assertion = (await navigator.credentials.get({
      publicKey: publicKeyOptions,
    })) as PublicKeyCredential | null;

    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = false;
    }

    if (!assertion) {
      return {
        success: false,
        errorType: 'cancelled',
      };
    }

    return {
      success: true,
      credentialId: bufferToBase64Url(assertion.rawId),
    };
  } catch (err: unknown) {
    if (typeof window !== 'undefined') {
      window.__pocketfyBiometricPromptActive = false;
    }
    const elapsedMs = Date.now() - startedAt;
    const errorName = err instanceof Error ? err.name : '';

    if (errorName === 'AbortError' || (errorName === 'NotAllowedError' && elapsedMs >= 350)) {
      return {
        success: false,
        errorType: 'cancelled',
      };
    }

    if (errorName === 'NotAllowedError') {
      return {
        success: false,
        errorType: 'not_enrolled',
        message:
          'No fingerprints are enrolled in device settings.',
      };
    }

    return {
      success: false,
      errorType: 'error',
      message: 'Could not verify fingerprint with system authenticator.',
    };
  }
}
