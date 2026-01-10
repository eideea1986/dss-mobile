import React, { useEffect, useState, useLayoutEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import client from '../api/client';

export default function DashboardScreen({ navigation }) {
    const [edges, setEdges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            ),
        });
    }, [navigation]);

    const handleLogout = async () => {
        Alert.alert(
            "Logout",
            "Sigur doriți să ieșiți?",
            [
                { text: "Nu", style: "cancel" },
                {
                    text: "Da",
                    onPress: async () => {
                        await AsyncStorage.removeItem('userToken');
                        navigation.replace('Login');
                    }
                }
            ]
        );
    };

    const fetchEdges = async () => {
        setLoading(true);
        try {
            const res = await client.get('/locations');
            setEdges(res.data || []);
            setError(null);
        } catch (e) {
            setError('Eroare la încărcarea locațiilor');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEdges();
    }, []);

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('LocationDetail', { locationId: item.locationId, name: item.name })}
        >
            <View style={styles.cardContent}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{item.name || 'Locație fără nume'}</Text>
                    <Text style={styles.locationId}>ID: {item.locationId}</Text>
                    {item.clientName && item.clientName !== 'Unassigned' && (
                        <Text style={styles.clientSub}>{item.clientName}</Text>
                    )}
                </View>
                <View style={[styles.statusBadge, { backgroundColor: (item.lastSeen && (new Date() - new Date(item.lastSeen) < 60000)) ? '#4caf50' : '#f44336' }]}>
                    <Text style={styles.statusText}>{(item.lastSeen && (new Date() - new Date(item.lastSeen) < 60000)) ? 'ONLINE' : 'OFFLINE'}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    if (loading) return (
        <View style={styles.centered}>
            <ActivityIndicator size="large" color="#2196f3" />
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={edges}
                keyExtractor={(item) => String(item.locationId)}
                renderItem={renderItem}
                onRefresh={fetchEdges}
                refreshing={loading}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.centered}>
                        <Text style={styles.empty}>Nu s-au găsit locații.</Text>
                        <TouchableOpacity onPress={fetchEdges} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Reîncearcă</Text>
                        </TouchableOpacity>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    list: { padding: 16 },
    card: {
        backgroundColor: '#1e1e1e',
        borderRadius: 12,
        marginBottom: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#333',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    cardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
    locationId: { fontSize: 12, color: '#888', marginTop: 4 },
    clientSub: { fontSize: 11, color: '#666', marginTop: 2 },
    statusBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6 },
    statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    error: { color: '#ff5252', textAlign: 'center', marginBottom: 20 },
    empty: { color: '#888', textAlign: 'center', fontSize: 16 },
    logoutBtn: { padding: 8 },
    logoutText: { color: '#2196f3', fontWeight: 'bold' },
    retryBtn: { marginTop: 15, padding: 10, backgroundColor: '#333', borderRadius: 8 },
    retryText: { color: '#fff' }
});
