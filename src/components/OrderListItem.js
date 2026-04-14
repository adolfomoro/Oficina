import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatCurrencyBRL, formatDateTime } from '../utils/orderFormatters';

function getStatusStyle(status) {
    switch (status) {
        case 'PAGO':
            return styles.statusPaid;
        case 'PARCIAL':
            return styles.statusPartial;
        default:
            return styles.statusOpen;
    }
}

export default function OrderListItem({ order, index, showMeta, onEdit, onManagePayments }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardTopRow}>
                {typeof index === 'number' ? (
                    <Text style={styles.rankBadge}>{String(index + 1).padStart(2, '0')}</Text>
                ) : null}
                <View style={styles.cardTitleWrap}>
                    <Text style={styles.cardTitle}>Ordem #{order.id}</Text>
                    <Text style={styles.cardPlate}>{order.placa}</Text>
                </View>
                <Text style={styles.valueText}>{formatCurrencyBRL(order.valorTotal)}</Text>
            </View>

            <View style={[styles.statusBadge, getStatusStyle(order.status)]}>
                <Text style={styles.statusText}>{order.status}</Text>
            </View>

            <Text style={styles.infoLine}>Cliente: {order.nomeCliente}</Text>
            <Text style={styles.infoLine}>Servico: {order.descricaoServicos}</Text>
            <Text style={styles.infoLine}>
                Pago: {formatCurrencyBRL(order.valorPago)} / {formatCurrencyBRL(order.valorTotal)}
            </Text>

            {showMeta ? (
                <View style={styles.metaRow}>
                    <Text style={styles.metaText}>Criada: {formatDateTime(order.createdAt)}</Text>
                    <Text style={styles.metaText}>Atualizada: {formatDateTime(order.updatedAt)}</Text>
                </View>
            ) : null}

            <View style={styles.actionsRow}>
                <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={onEdit}>
                    <Text style={styles.actionButtonText}>Editar Ordem</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.actionButton, styles.paymentButton]}
                    onPress={onManagePayments}
                >
                    <Text style={styles.actionButtonText}>Pagamentos</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#ffffff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#d9e4ef',
        padding: 14,
        marginBottom: 10,
    },
    cardTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rankBadge: {
        backgroundColor: '#e8f0fb',
        color: '#0b3a67',
        fontWeight: '800',
        fontSize: 12,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
        marginRight: 10,
        overflow: 'hidden',
    },
    cardTitleWrap: {
        flex: 1,
    },
    cardTitle: {
        color: '#10253b',
        fontWeight: '800',
        fontSize: 16,
    },
    cardPlate: {
        color: '#4f6a84',
        fontWeight: '600',
        marginTop: 2,
    },
    valueText: {
        color: '#0d7a46',
        fontWeight: '800',
        fontSize: 13,
    },
    statusBadge: {
        marginTop: 8,
        alignSelf: 'flex-start',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    statusOpen: {
        backgroundColor: '#e8f0fb',
    },
    statusPartial: {
        backgroundColor: '#fff3db',
    },
    statusPaid: {
        backgroundColor: '#dcfce7',
    },
    statusText: {
        color: '#0f172a',
        fontWeight: '700',
        fontSize: 12,
    },
    infoLine: {
        fontSize: 14,
        color: '#334155',
        marginTop: 6,
    },
    metaRow: {
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#e7eef6',
        paddingTop: 9,
        gap: 3,
    },
    metaText: {
        color: '#5f7287',
        fontSize: 12,
    },
    actionsRow: {
        marginTop: 12,
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        flex: 1,
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
    },
    editButton: {
        backgroundColor: '#0f4c81',
    },
    paymentButton: {
        backgroundColor: '#0369a1',
    },
    actionButtonText: {
        color: '#ffffff',
        fontWeight: '700',
        fontSize: 13,
    },
});
