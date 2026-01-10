// src/api/client.js
import axios from 'axios';

import AsyncStorage from '@react-native-async-storage/async-storage';

// Base URL of the Dispatch server
const API_BASE = 'http://194.107.163.227:8091/api';

const client = axios.create({
    baseURL: API_BASE,
    timeout: 10000,
});

// Add a request interceptor to include the JWT token
client.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem('userToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default client;
