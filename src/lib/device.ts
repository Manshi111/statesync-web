export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
}
export function getDeviceInfo(existingDeviceId?: string): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      deviceId: existingDeviceId || 'server-node',
      deviceName: 'Server Instance',
      deviceType: 'desktop',
      browser: 'Node.js',
      os: 'Unknown OS',
    };
  }

  // Persistent unique device ID per browser profile
  let deviceId = existingDeviceId;
  if (!deviceId) {
    const stored = localStorage.getItem('statesync_device_id');
    if (stored) {
      deviceId = stored;
    } else {
      deviceId = 'dev_' + Math.random().toString(36).substring(2, 9);
      localStorage.setItem('statesync_device_id', deviceId);
    }
  }

  const ua = navigator.userAgent;
  let os = 'Unknown OS';
  if (ua.includes('Win')) os = 'Windows PC';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS Device';
  else if (ua.includes('Linux')) os = 'Linux';

  let browser = 'Chrome';
  if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';

  let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';
  if (/iPad|Tablet/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/Mobi|Android|iPhone/i.test(ua)) {
    deviceType = 'mobile';
  }

  const deviceName = `${os} - ${browser} (${deviceId.slice(-4).toUpperCase()})`;

  return {
    deviceId,
    deviceName,
    deviceType,
    browser,
    os,
  };
}