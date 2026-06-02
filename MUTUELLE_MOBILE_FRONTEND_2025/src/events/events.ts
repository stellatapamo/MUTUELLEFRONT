
import { DeviceEventEmitter } from 'react-native';

export const AUTH_EVENTS = {
  LOGOUT: 'auth:logout',
};

export const emitLogout = () => {
  DeviceEventEmitter.emit(AUTH_EVENTS.LOGOUT);
};

export const listenLogout = (callback: () => void) => {
  const subscription = DeviceEventEmitter.addListener(
    AUTH_EVENTS.LOGOUT,
    callback
  );
  return () => subscription.remove();
};