import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
    getClientSuggestionsByName,
    getLatestOrderByExactPlate,
    getOrderById,
    getOrderEventsByOrderId,
    updateOrder,
} from '../database/db';
import {
    formatCurrencyBRL,
    formatCurrencyInputFromDigits,
    formatCurrencyInputFromNumber,
    formatDateTime,
    getOrderEventDetailLines,
    mapOrderRowToViewModel,
    parseCurrencyInputBRL,
} from '../utils/orderFormatters';

export default function EditOrderScreen({ route, navigation }) {
    const orderId = route.params?.orderId;
    const [loading, setLoading] = React.useState(true);
    const [placa, setPlaca] = React.useState('');
    const [nomeCliente, setNomeCliente] = React.useState('');
    const [descricaoServicos, setDescricaoServicos] = React.useState('');
    const [valorTotal, setValorTotal] = React.useState('');
    const [resumoPagamento, setResumoPagamento] = React.useState({
        valorPago: 0,
        valorRestante: 0,
        status: 'ABERTO',
    });
    const [events, setEvents] = React.useState([]);
    const [clientSuggestions, setClientSuggestions] = React.useState([]);
    const [showClientSuggestions, setShowClientSuggestions] = React.useState(false);
    const autoFilledClientRef = React.useRef('');

    const loadOrderData = React.useCallback(() => {
        const item = getOrderById(orderId);
        if (!item) {
            Alert.alert('Atencao', 'Ordem nao encontrada.');
            navigation.goBack();
            return;
        }

        const mapped = mapOrderRowToViewModel(item);
        setPlaca(mapped.placa);
        setNomeCliente(mapped.nomeCliente);
        setDescricaoServicos(mapped.descricaoServicos);
        setValorTotal(formatCurrencyInputFromNumber(mapped.valorTotal));
        setResumoPagamento({
            valorPago: mapped.valorPago,
            valorRestante: Math.max(mapped.valorTotal - mapped.valorPago, 0),
            status: mapped.status,
        });
        setEvents(getOrderEventsByOrderId(orderId));
        setLoading(false);
    }, [navigation, orderId]);

    React.useEffect(() => {
        if (!orderId) {
            Alert.alert('Atencao', 'Ordem invalida para edicao.');
            navigation.goBack();
            return;
        }

        loadOrderData();
    }, [navigation, orderId, loadOrderData]);

    React.useEffect(() => {
        if (route.params?.scannedPlate) {
            setPlaca(route.params.scannedPlate);
            navigation.setParams({ scannedPlate: undefined, scanToken: undefined });
        }
    }, [navigation, route.params?.scanToken, route.params?.scannedPlate]);

    React.useEffect(() => {
        const normalizedPlate = placa.trim().toUpperCase();
        if (normalizedPlate.length < 7) {
            return;
        }

        const latestOrder = getLatestOrderByExactPlate(normalizedPlate);
        const latestClient = latestOrder?.nome_cliente?.trim();
        if (!latestClient) {
            return;
        }

        const currentClientRaw = nomeCliente;
        const canAutoFill =
            currentClientRaw.length === 0 || currentClientRaw === autoFilledClientRef.current;
        if (canAutoFill) {
            setNomeCliente(latestClient);
            autoFilledClientRef.current = latestClient;
            setShowClientSuggestions(false);
        }
    }, [placa]);

    React.useEffect(() => {
        const typed = nomeCliente.trim();
        if (!typed) {
            setClientSuggestions([]);
            return;
        }

        setClientSuggestions(getClientSuggestionsByName(typed, 3));
    }, [nomeCliente]);

    const handleClientTextChange = React.useCallback((text) => {
        setNomeCliente(text);
        setShowClientSuggestions(true);

        if (text.trim() !== autoFilledClientRef.current) {
            autoFilledClientRef.current = '';
        }
    }, []);

    const handleSelectClientSuggestion = React.useCallback((suggestionName) => {
        setNomeCliente(suggestionName);
        setShowClientSuggestions(false);
    }, []);

    const handleSave = () => {
        if (!placa.trim() || !nomeCliente.trim() || !descricaoServicos.trim() || !valorTotal.trim()) {
            Alert.alert('Atencao', 'Preencha todos os campos.');
            return;
        }

        const parsedValue = parseCurrencyInputBRL(valorTotal);
        if (Number.isNaN(parsedValue) || parsedValue < 0) {
            Alert.alert('Atencao', 'Informe um valor total valido.');
            return;
        }

        try {
            updateOrder({
                id: orderId,
                placa,
                nomeCliente,
                descricaoServicos,
                valorTotal: parsedValue,
            });

            loadOrderData();
            Alert.alert('Sucesso', `Ordem #${orderId} atualizada com sucesso.`);
        } catch (error) {
            Alert.alert('Validacao', error?.message || 'Nao foi possivel salvar a OS.');
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingWrap}>
                <Text style={styles.loadingText}>Carregando ordem...</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Text style={styles.header}>Edicao da Ordem #{orderId}</Text>

            <Text style={styles.label}>Placa</Text>
            <View style={styles.plateRow}>
                <TextInput
                    value={placa}
                    onChangeText={setPlaca}
                    placeholder="ABC1D23"
                    autoCapitalize="characters"
                    style={[styles.input, styles.plateInput]}
                />
                <TouchableOpacity
                    style={styles.scanButton}
                    onPress={() => navigation.navigate('PlateScanner', { returnScreen: 'EditOrder', orderId })}
                >
                    <Text style={styles.scanButtonText}>Camera</Text>
                </TouchableOpacity>
            </View>

            <Text style={styles.label}>Nome do cliente</Text>
            <TextInput
                value={nomeCliente}
                onChangeText={handleClientTextChange}
                placeholder="Nome completo"
                style={styles.input}
                onFocus={() => setShowClientSuggestions(true)}
                onBlur={() => {
                    setTimeout(() => {
                        setShowClientSuggestions(false);
                    }, 120);
                }}
            />

            {showClientSuggestions && clientSuggestions.length > 0 ? (
                <View style={styles.suggestionsWrap}>
                    {clientSuggestions.map((item) => (
                        <TouchableOpacity
                            key={item.nome_cliente}
                            style={styles.suggestionItem}
                            onPress={() => handleSelectClientSuggestion(item.nome_cliente)}
                        >
                            <Text style={styles.suggestionTitle}>{item.nome_cliente}</Text>
                            <Text style={styles.suggestionMeta}>{item.total_os} OS</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            ) : null}

            <Text style={styles.label}>Descricao dos servicos</Text>
            <TextInput
                value={descricaoServicos}
                onChangeText={setDescricaoServicos}
                placeholder="Troca de oleo, alinhamento..."
                style={[styles.input, styles.textArea]}
                multiline
            />

            <Text style={styles.label}>Valor total</Text>
            <TextInput
                value={valorTotal}
                onChangeText={(text) => setValorTotal(formatCurrencyInputFromDigits(text))}
                placeholder="0,00"
                keyboardType="decimal-pad"
                style={styles.input}
            />

            <View style={styles.paymentSummaryCard}>
                <Text style={styles.paymentSummaryTitle}>Resumo de Pagamento</Text>
                <Text style={styles.paymentSummaryLine}>Status dinamico: {resumoPagamento.status}</Text>
                <Text style={styles.paymentSummaryLine}>Pago: {formatCurrencyBRL(resumoPagamento.valorPago)}</Text>
                <Text style={styles.paymentSummaryLine}>
                    Restante: {formatCurrencyBRL(resumoPagamento.valorRestante)}
                </Text>
            </View>

            <TouchableOpacity
                style={styles.managePaymentsButton}
                onPress={() => navigation.navigate('ManagePayments', { orderId })}
            >
                <Text style={styles.managePaymentsButtonText}>Efetuar / Alterar Pagamentos</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button} onPress={handleSave}>
                <Text style={styles.buttonText}>Salvar Alteracoes</Text>
            </TouchableOpacity>

            <View style={styles.logCard}>
                <Text style={styles.logTitle}>Historico da OS</Text>
                {events.length === 0 ? (
                    <Text style={styles.logEmpty}>Sem eventos registrados.</Text>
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
        fontSize: 20,
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 14,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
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
        marginBottom: 14,
    },
    suggestionsWrap: {
        marginTop: -8,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    suggestionItem: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
    },
    suggestionTitle: {
        color: '#0f172a',
        fontSize: 14,
        fontWeight: '600',
    },
    suggestionMeta: {
        color: '#64748b',
        fontSize: 12,
        marginTop: 2,
    },
    plateRow: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
    },
    plateInput: {
        flex: 1,
    },
    scanButton: {
        backgroundColor: '#0f4c81',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 14,
    },
    scanButtonText: {
        color: '#fff',
        fontWeight: '700',
    },
    textArea: {
        minHeight: 90,
        textAlignVertical: 'top',
    },
    paymentSummaryCard: {
        backgroundColor: '#eaf4ff',
        borderWidth: 1,
        borderColor: '#c7ddf5',
        borderRadius: 10,
        padding: 12,
        marginBottom: 14,
    },
    paymentSummaryTitle: {
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 6,
    },
    paymentSummaryLine: {
        color: '#1e293b',
        marginBottom: 3,
        fontSize: 13,
    },
    managePaymentsButton: {
        backgroundColor: '#0369a1',
        borderRadius: 8,
        paddingVertical: 12,
        marginBottom: 10,
    },
    managePaymentsButtonText: {
        color: '#fff',
        textAlign: 'center',
        fontWeight: '700',
    },
    button: {
        backgroundColor: '#16a34a',
        borderRadius: 8,
        paddingVertical: 14,
        marginTop: 8,
    },
    buttonText: {
        color: '#fff',
        textAlign: 'center',
        fontSize: 16,
        fontWeight: '700',
    },
    logCard: {
        marginTop: 14,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#dbe5ef',
        borderRadius: 10,
        padding: 12,
    },
    logTitle: {
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 8,
    },
    logEmpty: {
        color: '#64748b',
        fontSize: 13,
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
