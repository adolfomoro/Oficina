import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
    createOrder,
    getClientSuggestionsByName,
    getLatestOrderByExactPlate,
} from '../database/db';
import { formatCurrencyInputFromDigits, parseCurrencyInputBRL } from '../utils/orderFormatters';

export default function CreateOrderScreen({ navigation, route }) {
    const [placa, setPlaca] = React.useState('');
    const [nomeCliente, setNomeCliente] = React.useState('');
    const [descricaoServicos, setDescricaoServicos] = React.useState('');
    const [valorTotal, setValorTotal] = React.useState('');
    const [clientSuggestions, setClientSuggestions] = React.useState([]);
    const [showClientSuggestions, setShowClientSuggestions] = React.useState(false);
    const autoFilledClientRef = React.useRef('');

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

        const suggestions = getClientSuggestionsByName(typed, 3);
        setClientSuggestions(suggestions);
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

        createOrder({
            placa,
            nomeCliente,
            descricaoServicos,
            valorTotal: parsedValue,
        });

        Alert.alert('Sucesso', 'Ordem de servico criada com sucesso.');
        setPlaca('');
        setNomeCliente('');
        setDescricaoServicos('');
        setValorTotal('');
    };

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Placa do carro</Text>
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
                    onPress={() => navigation.navigate('PlateScanner', { returnScreen: 'CreateOrder' })}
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

            <TouchableOpacity style={styles.button} onPress={handleSave}>
                <Text style={styles.buttonText}>Salvar Ordem</Text>
            </TouchableOpacity>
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
});
