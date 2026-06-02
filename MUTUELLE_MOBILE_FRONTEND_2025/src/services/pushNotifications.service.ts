import * as Notifications from 'expo-notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import axios from 'axios';
import api from '../api/axiosInstance';
import { API_ENDPOINTS } from '../constants/api';

export async function registerForPushNotificationsAsync(previewToken?: string) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        alert('Les permissions de notification ont été refusées !');
        return;
    }
      

    // ✅ SDK 53+ : Les notifications push ne fonctionnent plus dans Expo Go (StoreClient)
    // On vérifie l'environnement avant de tenter de récupérer le token
    const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

    if (isExpoGo) {
        console.warn('⚠️ Push notifications (remote) non supportées dans Expo Go (SDK 53+).');
        console.warn('Veuillez utiliser un "Development Build" pour tester les notifications réelles.');
        return null;
    }

    let token = null;

    try {
        // Récupération du token
        const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId: Constants?.expoConfig?.extra?.eas?.projectId,
        }); 
        token = tokenData.data;

        if (token && previewToken !== token) {
            // Envoi au backend
            console.log('📡 Push Token local:', token);
            const rest = await api.post(API_ENDPOINTS.sendTokenPush, { token });
            console.log('tokentoken : ', token, token)
        }
    } catch (error) {
        console.error('❌ Erreur lors de la récupération du Push Token:', error);
    }

    // Gérer les notifications quand l'app est ouverte
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
        }),
    });

    return token;
}