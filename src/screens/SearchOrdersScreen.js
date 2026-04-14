import React from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import OrderListItem from '../components/OrderListItem';
import { searchOrdersByPlate } from '../database/db';
import { mapOrderRowToViewModel } from '../utils/orderFormatters';

export default function SearchOrdersScreen({ navigation, route }) {
    const [placaBusca, setPlacaBusca] = React.useState('');
    const [ordens, setOrdens] = React.useState([]);

    const runSearch = React.useCallback((showEmptyAlert = false) => {
        if (!placaBusca.trim()) {
            Alert.alert('Atencao', 'Informe uma placa para consultar.');
            return;
        }

        const result = searchOrdersByPlate(placaBusca);
        const mapped = result.map(mapOrderRowToViewModel);

        setOrdens(mapped);

        if (showEmptyAlert && mapped.length === 0) {
            Alert.alert('Consulta', 'Nenhuma ordem encontrada para esta placa.');
        }
    }, [placaBusca]);

    const handleSearch = () => {
        runSearch(true);
    };

    useFocusEffect(
        React.useCallback(() => {
            if (placaBusca.trim()) {
                runSearch(false);
            }
        }, [placaBusca, runSearch])
    );

    React.useEffect(() => {
        if (route.params?.scannedPlate) {
            setPlacaBusca(route.params.scannedPlate);
            setOrdens([]);
            navigation.setParams({ scannedPlate: undefined, scanToken: undefined });
        }
    }, [navigation, route.params?.scanToken, route.params?.scannedPlate]);

    const goToEdit = (orderId) => {
        navigation.navigate('EditOrder', { orderId });
    };

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Digite a placa</Text>
            <View style={styles.searchRow}>
                <TextInput
                    value={placaBusca}
                    onChangeText={setPlacaBusca}
                    style={[styles.input, styles.searchInput]}
                    autoCapitalize="characters"
                    placeholder="ABC1D23"
                />
                <TouchableOpacity
                    style={styles.scanButton}
                    onPress={() => navigation.navigate('PlateScanner', { returnScreen: 'SearchOrders' })}
                >
                    <Text style={styles.scanButtonText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                    <Text style={styles.searchButtonText}>Buscar</Text>
                </TouchableOpacity>
            </View>

            {ordens.map((order) => (
                <OrderListItem
                    key={order.id}
                    order={order}
                    showMeta={false}
                    onEdit={() => goToEdit(order.id)}
                    onManagePayments={() => navigation.navigate('ManagePayments', { orderId: order.id })}
                />
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: '#f8fafc',
        flexGrow: 1,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 8,
        color: '#0f172a',
    },
    searchRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        marginBottom: 0,
    },
    input: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 10,
    },
    searchButton: {
        backgroundColor: '#1d4ed8',
        borderRadius: 8,
        paddingHorizontal: 14,
        justifyContent: 'center',
    },
    scanButton: {
        backgroundColor: '#0f4c81',
        borderRadius: 8,
        paddingHorizontal: 10,
        justifyContent: 'center',
    },
    searchButtonText: {
        color: '#fff',
        fontWeight: '700',
    },
    scanButtonText: {
        color: '#fff',
        fontWeight: '700',
    },
});
