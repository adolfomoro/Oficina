import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { Camera as StreamCamera } from 'react-native-vision-camera-text-recognition';

function extractPlateCandidate(rawText) {
    const text = String(rawText || '').toUpperCase();
    const compact = text.replace(/[^A-Z0-9]/g, '');

    // Mercosul: AAA1A23 | Antiga: AAA1234
    const match = compact.match(/([A-Z]{3}[0-9][A-Z][0-9]{2}|[A-Z]{3}[0-9]{4})/);
    return match ? match[1] : '';
}

export default function PlateScannerScreen({ route, navigation }) {
    const returnScreen = route.params?.returnScreen;
    const orderId = route.params?.orderId;

    const { hasPermission, requestPermission } = useCameraPermission();
    const [locked, setLocked] = React.useState(false);
    const [detectedPlate, setDetectedPlate] = React.useState('');
    const device = useCameraDevice('back');
    const lastRawLogRef = React.useRef('');
    const lastProcessedAtRef = React.useRef(0);
    const minProcessIntervalMs = 650;

    const extractRawTextFromPayload = React.useCallback((payload) => {
        if (!payload) {
            return '';
        }

        if (typeof payload === 'string') {
            return payload;
        }

        if (Array.isArray(payload)) {
            return payload
                .map((item) => {
                    if (!item) {
                        return '';
                    }

                    if (typeof item === 'string') {
                        return item;
                    }

                    return item.resultText || item.text || '';
                })
                .filter(Boolean)
                .join('\n');
        }

        if (typeof payload === 'object') {
            return payload.resultText || payload.text || '';
        }

        return '';
    }, []);

    const extractPlateFromPayload = React.useCallback((payload) => {
        if (!payload) {
            return '';
        }

        if (typeof payload === 'string') {
            return extractPlateCandidate(payload);
        }

        if (Array.isArray(payload)) {
            for (let index = 0; index < payload.length; index += 1) {
                const item = payload[index];
                if (!item) {
                    continue;
                }

                if (typeof item === 'string') {
                    const fromString = extractPlateCandidate(item);
                    if (fromString) {
                        return fromString;
                    }
                    continue;
                }

                const candidateText = item.resultText || item.text || '';
                const fromObject = extractPlateCandidate(candidateText);
                if (fromObject) {
                    return fromObject;
                }
            }
            return '';
        }

        if (typeof payload === 'object') {
            return extractPlateCandidate(payload.resultText || payload.text || '');
        }

        return '';
    }, []);

    const sendPlateBack = React.useCallback(
        (plateValue) => {
            const normalized = extractPlateCandidate(plateValue);
            if (!normalized) {
                return;
            }

            if (!returnScreen) {
                Alert.alert('Erro', 'Tela de retorno do scanner nao definida.');
                return;
            }

            navigation.navigate({
                name: returnScreen,
                params: {
                    orderId,
                    scannedPlate: normalized,
                    scanToken: Date.now(),
                },
                merge: true,
            });
        },
        [navigation, orderId, returnScreen]
    );

    React.useEffect(() => {
        console.log('[PlateScanner] mounted', {
            permissionGranted: hasPermission,
            returnScreen,
            orderId,
        });
    }, [hasPermission, orderId, returnScreen]);

    const handleTextStream = React.useCallback(
        (payload) => {
            if (locked) {
                return;
            }

            const now = Date.now();
            if (now - lastProcessedAtRef.current < minProcessIntervalMs) {
                return;
            }
            lastProcessedAtRef.current = now;

            const rawText = extractRawTextFromPayload(payload);
            if (!rawText) {
                return;
            }

            if (rawText !== lastRawLogRef.current) {
                lastRawLogRef.current = rawText;
            }

            const plate = extractPlateFromPayload(payload);
            if (!plate) {
                return;
            }

            console.log('[PlateScanner] plate detected', plate);
            setLocked(true);
            setDetectedPlate(plate);
            sendPlateBack(plate);
        },
        [extractPlateFromPayload, extractRawTextFromPayload, locked, sendPlateBack]
    );

    if (!device) {
        return <View style={styles.container} />;
    }

    if (!hasPermission) {
        return (
            <View style={styles.permissionWrap}>
                <Text style={styles.permissionTitle}>Permissao de camera necessaria</Text>
                <Text style={styles.permissionText}>
                    Para escanear a placa, permita o acesso a camera.
                </Text>
                <TouchableOpacity style={styles.actionButton} onPress={requestPermission}>
                    <Text style={styles.actionButtonText}>Permitir camera</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StreamCamera
                style={styles.camera}
                device={device}
                isActive={!locked}
                mode="recognize"
                options={{ language: 'latin' }}
                callback={handleTextStream}
            />

            <View style={styles.overlay}>
                <Text style={styles.title}>Escanear placa</Text>
                <Text style={styles.hint}>
                    A camera esta em busca continua. Quando detectar placa Mercosul ou antiga, preenche e fecha automaticamente.
                </Text>

                {detectedPlate ? (
                    <View style={styles.detectedWrap}>
                        <Text style={styles.detectedLabel}>Placa detectada</Text>
                        <Text style={styles.detectedValue}>{detectedPlate}</Text>
                    </View>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        backgroundColor: '#0b2239',
        padding: 14,
        gap: 8,
    },
    title: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '800',
    },
    hint: {
        color: '#b8d1ea',
        fontSize: 12,
    },
    detectedWrap: {
        backgroundColor: '#173a5a',
        borderRadius: 8,
        padding: 10,
        marginTop: 4,
    },
    detectedLabel: {
        color: '#b8d1ea',
        fontSize: 12,
    },
    detectedValue: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: 1,
        marginTop: 2,
    },
    actionButton: {
        backgroundColor: '#2563eb',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: '700',
    },
    permissionWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#eef3f8',
        padding: 20,
    },
    permissionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 8,
        textAlign: 'center',
    },
    permissionText: {
        fontSize: 14,
        color: '#475569',
        textAlign: 'center',
        marginBottom: 12,
    },
});
