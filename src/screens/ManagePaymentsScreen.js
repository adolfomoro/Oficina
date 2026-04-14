import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
    addPaymentToOrder,
    getOrderById,
    getOrderEventsByOrderId,
    getPaymentsByOrderId,
    removePaymentFromOrder,
} from '../database/db';
import { PAYMENT_METHOD_OPTIONS, normalizePaymentMethod } from '../constants/orderStatus';
import {
    formatCurrencyBRL,
    formatCurrencyInputFromDigits,
    formatDateTime,
    getOrderEventDetailLines,
    mapOrderRowToViewModel,
    parseCurrencyInputBRL,
} from '../utils/orderFormatters';

export default function ManagePaymentsScreen({ route, navigation }) {
    const orderId = route.params?.orderId;
    const [loading, setLoading] = React.useState(true);
    const [order, setOrder] = React.useState(null);
    const [payments, setPayments] = React.useState([]);
    const [events, setEvents] = React.useState([]);
    const [novoPagamentoValor, setNovoPagamentoValor] = React.useState('');
    const [novoPagamentoMetodo, setNovoPagamentoMetodo] = React.useState('PIX');

    const loadData = React.useCallback(() => {
        const item = getOrderById(orderId);
        if (!item) {
            Alert.alert('Atencao', 'Ordem nao encontrada.');
            navigation.goBack();
            return;
        }

        setOrder(mapOrderRowToViewModel(item));
        setPayments(getPaymentsByOrderId(orderId));
        setEvents(getOrderEventsByOrderId(orderId));
        setLoading(false);
    }, [navigation, orderId]);

    React.useEffect(() => {
        if (!orderId) {
            Alert.alert('Atencao', 'Ordem invalida.');
            navigation.goBack();
            return;
        }

        loadData();
    }, [orderId, navigation, loadData]);

    const handleAddPayment = () => {
        const parsedValue = parseCurrencyInputBRL(novoPagamentoValor);
        if (Number.isNaN(parsedValue) || parsedValue <= 0) {
            Alert.alert('Atencao', 'Informe um valor de pagamento valido.');
            return;
        }

        try {
            addPaymentToOrder({
                orderId,
                valor: parsedValue,
                formaPagamento: normalizePaymentMethod(novoPagamentoMetodo),
            });

            setNovoPagamentoValor('');
            setNovoPagamentoMetodo('PIX');
            loadData();
        } catch (error) {
            Alert.alert('Validacao', error?.message || 'Nao foi possivel efetuar pagamento.');
        }
    };

    const handleRemovePayment = (paymentId) => {
        try {
            removePaymentFromOrder({ paymentId, orderId });
            loadData();
        } catch (error) {
            Alert.alert('Validacao', error?.message || 'Nao foi possivel excluir o pagamento.');
        }
    };

    if (loading || !order) {
        return (
            <View style={styles.loadingWrap}>
                <Text style={styles.loadingText}>Carregando pagamentos...</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Text style={styles.header}>Pagamentos da OS #{order.id}</Text>
            <Text style={styles.subHeader}>{order.nomeCliente} - {order.placa}</Text>

            <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Resumo</Text>
                <Text style={styles.summaryLine}>Status: {order.status}</Text>
                <Text style={styles.summaryLine}>Total: {formatCurrencyBRL(order.valorTotal)}</Text>
                <Text style={styles.summaryLine}>Pago: {formatCurrencyBRL(order.valorPago)}</Text>
                <Text style={styles.summaryLine}>Restante: {formatCurrencyBRL(Math.max(order.valorTotal - order.valorPago, 0))}</Text>
            </View>

            <Text style={styles.label}>Valor do pagamento</Text>
            <TextInput
                value={novoPagamentoValor}
                onChangeText={(text) => setNovoPagamentoValor(formatCurrencyInputFromDigits(text))}
                placeholder="0,00"
                keyboardType="decimal-pad"
                style={styles.input}
            />

            <Text style={styles.label}>Forma de pagamento</Text>
            <View style={styles.methodsRow}>
                {PAYMENT_METHOD_OPTIONS.map((method) => {
                    const selected = novoPagamentoMetodo === method;
                    return (
                        <TouchableOpacity
                            key={method}
                            style={[styles.methodChip, selected && styles.methodChipSelected]}
                            onPress={() => setNovoPagamentoMetodo(method)}
                        >
                            <Text style={[styles.methodChipText, selected && styles.methodChipTextSelected]}>
                                {method}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <TouchableOpacity style={styles.addButton} onPress={handleAddPayment}>
                <Text style={styles.addButtonText}>Efetuar pagamento</Text>
            </TouchableOpacity>

            <View style={styles.listWrap}>
                <Text style={styles.listTitle}>Lista de pagamentos</Text>
                {payments.length === 0 ? (
                    <Text style={styles.emptyText}>Nenhum pagamento registrado.</Text>
                ) : (
                    payments.map((payment) => (
                        <View key={payment.id} style={styles.paymentItem}>
                            <View style={styles.paymentInfo}>
                                <Text style={styles.paymentValue}>{formatCurrencyBRL(payment.valor)}</Text>
                                <Text style={styles.paymentMeta}>
                                    {payment.forma_pagamento} - {formatDateTime(payment.created_at)}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={styles.removeButton}
                                onPress={() => handleRemovePayment(payment.id)}
                            >
                                <Text style={styles.removeButtonText}>Excluir</Text>
                            </TouchableOpacity>
                        </View>
                    ))
                )}
            </View>

            <View style={styles.logCard}>
                <Text style={styles.logTitle}>Historico de eventos</Text>
                {events.length === 0 ? (
                    <Text style={styles.emptyText}>Sem eventos registrados.</Text>
                ) : (
                    events.map((event) => {
                        const detailLines = getOrderEventDetailLines(event);

                        return (
                            <View key={event.id} style={styles.logItem}>
                                <Text style={styles.logItemTitle}>{event.tipo}</Text>
                                <Text style={styles.logItemText}>{event.descricao}</Text>
                                {detailLines.map((line, idx) => (
                                    <Text key={`${event.id}-detail-${idx}`} style={styles.logDetailLine}>
                                        {line}
                                    </Text>
                                ))}
                                <Text style={styles.logItemDate}>{formatDateTime(event.created_at)}</Text>
                            </View>
                        );
                    })
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    loadingWrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#eef3f8',
    },
    loadingText: {
        color: '#1e293b',
        fontSize: 16,
        fontWeight: '600',
    },
    container: {
        padding: 16,
        backgroundColor: '#f8fafc',
        flexGrow: 1,
    },
    header: {
        fontSize: 21,
        fontWeight: '800',
        color: '#0f172a',
    },
    subHeader: {
        color: '#475569',
        marginTop: 2,
        marginBottom: 12,
    },
    summaryCard: {
        backgroundColor: '#eaf4ff',
        borderWidth: 1,
        borderColor: '#c7ddf5',
        borderRadius: 10,
        padding: 12,
        marginBottom: 14,
    },
    summaryTitle: {
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 6,
    },
    summaryLine: {
        color: '#1e293b',
        marginBottom: 3,
        fontSize: 13,
    },
    label: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 6,
        color: '#0f172a',
    },
    input: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
    },
    methodsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    methodChip: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        backgroundColor: '#ffffff',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    methodChipSelected: {
        backgroundColor: '#0f4c81',
        borderColor: '#0f4c81',
    },
    methodChipText: {
        color: '#334155',
        fontWeight: '700',
        fontSize: 12,
    },
    methodChipTextSelected: {
        color: '#ffffff',
    },
    addButton: {
        backgroundColor: '#0369a1',
        borderRadius: 8,
        paddingVertical: 12,
        marginBottom: 14,
    },
    addButtonText: {
        color: '#fff',
        textAlign: 'center',
        fontWeight: '700',
    },
    listWrap: {
        backgroundColor: '#ffffff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#dbe5ef',
        padding: 10,
        marginBottom: 14,
    },
    listTitle: {
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 8,
    },
    emptyText: {
        color: '#64748b',
        fontSize: 13,
    },
    paymentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        borderTopColor: '#e5edf5',
        paddingTop: 8,
        marginTop: 8,
    },
    paymentInfo: {
        flex: 1,
        paddingRight: 10,
    },
    paymentValue: {
        fontWeight: '800',
        color: '#0f172a',
    },
    paymentMeta: {
        color: '#475569',
        fontSize: 12,
        marginTop: 2,
    },
    removeButton: {
        backgroundColor: '#fee2e2',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    removeButtonText: {
        color: '#991b1b',
        fontWeight: '700',
        fontSize: 12,
    },
    logCard: {
        backgroundColor: '#ffffff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#dbe5ef',
        padding: 10,
    },
    logTitle: {
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 8,
    },
    logItem: {
        borderTopWidth: 1,
        borderTopColor: '#e5edf5',
        paddingTop: 8,
        marginTop: 8,
    },
    logItemTitle: {
        fontWeight: '700',
        color: '#0f172a',
        fontSize: 12,
    },
    logItemText: {
        color: '#334155',
        marginTop: 2,
        fontSize: 13,
    },
    logItemDate: {
        color: '#64748b',
        marginTop: 2,
        fontSize: 12,
    },
    logDetailLine: {
        color: '#1e293b',
        marginTop: 2,
        fontSize: 12,
    },
});
