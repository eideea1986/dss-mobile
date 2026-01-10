import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import client from '../api/client';

export default function LocationDetailScreen({ route, navigation }) {
    const { locationId, name } = route.params;
    const [armingData, setArmingData] = useState(null);
    const [locationInfo, setLocationInfo] = useState(null);
    const [cameras, setCameras] = useState([]);
    const [loading, setLoading] = useState(true);

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity onPress={fetchState} style={styles.headerBtn}>
                    <Text style={styles.headerBtnText}>Refresh</Text>
                </TouchableOpacity>
            ),
        });
    }, [navigation, locationId]);

    const fetchState = async () => {
        setLoading(true);
        try {
            const res = await client.get(`/locations/${locationId}/arming`);
            setArmingData(res.data?.mode || null);
            setLocationInfo(res.data?.location || null);
            setCameras(res.data?.cameras || []);
        } catch (e) {
            Alert.alert('Eroare', 'Nu s-a putut prelua starea arming');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchState();
    }, [locationId]);

    const sendCommand = async (payload) => {
        try {
            await client.post(`/locations/${locationId}/mode`, payload);
            Alert.alert('Succes', 'Comandă trimisă cu succes');
            // refresh after a short delay to see if it took effect
            setTimeout(fetchState, 2000);
        } catch (e) {
            Alert.alert('Eroare', `Nu s-a putut seta scenariul: ${JSON.stringify(payload)}`);
        }
    };

    const getModeLabel = (m) => {
        // 1. Custom label from Edge
        if (armingData?.labels?.[m]) return armingData.labels[m];

        // 2. Scenario defaults
        if (m === 'SCENARIO_1') return 'SCENARIU 1';
        if (m === 'SCENARIO_2') return 'SCENARIU 2';
        if (m === 'SCENARIO_3') return 'SCENARIU 3';

        // 3. Find in schedules
        const sch = armingData?.schedules?.find(s => s.id === m);
        if (sch) return sch.name;

        return m || 'NECUNOSCUT';
    };

    const ScenarioCard = ({ mode, isActive, color }) => {
        return (
            <TouchableOpacity
                style={[styles.modeCard, isActive && { borderColor: color, borderWidth: 2 }]}
                onPress={() => sendCommand({ [mode]: !isActive })}
            >
                <View style={[styles.indicator, { backgroundColor: color }]} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.modeLabel}>{getModeLabel(mode)}</Text>
                    <Text style={[styles.statusText, { color: isActive ? '#4caf50' : '#888' }]}>
                        {isActive ? 'ACTIVAT' : 'DEZACTIVAT'}
                    </Text>
                </View>
                {isActive && <View style={[styles.activeDot, { backgroundColor: '#4caf50' }]} />}
            </TouchableOpacity>
        );
    };

    if (loading && !armingData) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color="#2196f3" />
            </View>
        );
    }

    const availableModes = [
        ...(armingData?.schedules || []).map(s => ({ id: s.id, type: 'schedule' })),
        { id: 'SCENARIO_1', type: 'scenario' },
        { id: 'SCENARIO_2', type: 'scenario' },
        { id: 'SCENARIO_3', type: 'scenario' },
    ];

    const getColor = (id, type) => {
        if (type === 'scenario') {
            if (id === 'SCENARIO_1') return '#2196f3';
            if (id === 'SCENARIO_2') return '#9c27b0';
            if (id === 'SCENARIO_3') return '#ff9800';
        }
        return '#607d8b';
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.locationName}>{locationInfo?.name || name || 'Locație'}</Text>
                <Text style={styles.clientName}>{locationInfo?.clientName || 'Client Nespecificat'}</Text>
                {armingData?.lastUpdated && (
                    <Text style={styles.lastUpdated}>Actualizat: {new Date(armingData.lastUpdated).toLocaleString('ro-RO')}</Text>
                )}
            </View>

            {cameras.length > 0 && (
                <View style={[styles.section, { borderBottomWidth: 1, borderBottomColor: '#333' }]}>
                    <Text style={styles.sectionTitle}>CAMERE SUPRAVEGHERE ({cameras.length})</Text>
                    {cameras.map(cam => (
                        <View key={cam.cameraId} style={styles.camRow}>
                            <View style={[styles.statusDot, { backgroundColor: cam.status === 'online' ? '#4caf50' : '#f44336' }]} />
                            <View>
                                <Text style={styles.camName}>{cam.name || cam.ip || cam.cameraId}</Text>
                                <Text style={styles.camId}>{cam.cameraId} • {cam.ip || 'Portabil'}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            )}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>SCENARII & PROGRAME</Text>
                {availableModes.map(m => (
                    <ScenarioCard
                        key={m.id}
                        mode={m.id}
                        isActive={armingData?.modes?.[m.id] === true}
                        color={getColor(m.id, m.type)}
                    />
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
    header: { padding: 24, backgroundColor: '#1e1e1e', borderBottomWidth: 1, borderBottomColor: '#333' },
    locationName: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    clientName: { fontSize: 16, color: '#aaa', marginTop: 4, marginBottom: 8 },
    lastUpdated: { fontSize: 11, color: '#666' },
    section: { padding: 20 },
    sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#555', marginBottom: 16, letterSpacing: 1 },
    modeCard: {
        backgroundColor: '#1e1e1e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#333'
    },
    indicator: { width: 4, height: 40, borderRadius: 2, marginRight: 16 },
    modeLabel: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
    statusText: { fontSize: 13, marginTop: 4, fontWeight: '600' },
    activeDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 10 },
    headerBtn: { padding: 8 },
    headerBtnText: { color: '#2196f3', fontWeight: 'bold' },
    camRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#1e1e1e', padding: 12, borderRadius: 8 },
    statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
    camName: { color: '#fff', fontSize: 16, fontWeight: '500' },
    camId: { color: '#888', fontSize: 12, marginTop: 2 }
});
