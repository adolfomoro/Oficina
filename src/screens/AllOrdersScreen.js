import React from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import OrderListItem from '../components/OrderListItem';
import { getAllOrdersSortedByLastChange } from '../database/db';
import { mapOrderRowToViewModel } from '../utils/orderFormatters';

export default function AllOrdersScreen({ navigation }) {
    const [orders, setOrders] = React.useState([]);
    const [refreshing, setRefreshing] = React.useState(false);

    const loadOrders = React.useCallback(() => {
        const rows = getAllOrdersSortedByLastChange();
        setOrders(rows.map(mapOrderRowToViewModel));
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            loadOrders();
        }, [loadOrders])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadOrders();
        setRefreshing(false);
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerBlock}>
                <Text style={styles.headerTitle}>Todas as Ordens</Text>
                <Text style={styles.headerSubtitle}>Ordenadas por ultima modificacao e criacao</Text>
            </View>

            <FlatList
                data={orders}
                keyExtractor={(item) => String(item.id)}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                contentContainerStyle={orders.length === 0 ? styles.emptyContent : styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyTitle}>Nenhuma ordem cadastrada</Text>
                        <Text style={styles.emptyText}>Crie a primeira ordem na tela de cadastro.</Text>
                    </View>
                }
                renderItem={({ item, index }) => (
                    <OrderListItem
                        order={item}
                        index={index}
                        showMeta
                        onEdit={() => navigation.navigate('EditOrder', { orderId: item.id })}
                        onManagePayments={() =>
                            navigation.navigate('ManagePayments', { orderId: item.id })
                        }
                    />
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#eef3f8',
    },
    headerBlock: {
        paddingHorizontal: 18,
        paddingTop: 18,
        paddingBottom: 10,
        backgroundColor: '#0b2239',
        borderBottomLeftRadius: 22,
        borderBottomRightRadius: 22,
    },
    headerTitle: {
        color: '#ffffff',
        fontSize: 24,
        fontWeight: '800',
    },
    headerSubtitle: {
        color: '#b8d1ea',
        marginTop: 4,
        fontSize: 13,
        fontWeight: '500',
    },
    listContent: {
        padding: 14,
    },
    emptyContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    emptyState: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#d8e3ef',
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0f172a',
        marginBottom: 8,
    },
    emptyText: {
        color: '#475569',
        fontSize: 14,
    },
});
