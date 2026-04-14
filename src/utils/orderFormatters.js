import { getOrderPaymentStatus } from '../constants/orderStatus';

export function formatCurrencyBRL(value) {
    const amount = Number(value || 0);
    return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDateTime(dateText) {
    if (!dateText) {
        return '-';
    }

    const normalized = String(dateText).replace(' ', 'T');
    const parsed = new Date(normalized);

    if (Number.isNaN(parsed.getTime())) {
        return String(dateText);
    }

    return parsed.toLocaleString('pt-BR');
}

export function formatCurrencyInputFromDigits(text) {
    const digits = String(text || '').replace(/\D/g, '');
    if (!digits) {
        return '';
    }

    const amount = Number(digits) / 100;
    return amount.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatCurrencyInputFromNumber(value) {
    const amount = Number(value || 0);
    return amount.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function parseCurrencyInputBRL(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) {
        return Number.NaN;
    }

    const normalized = trimmed.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
    return Number(normalized);
}

export function mapOrderRowToViewModel(row) {
    const valorTotal = Number(row.valor_total || 0);
    const valorPago = Number(row.valor_pago || 0);

    return {
        id: row.id,
        placa: row.placa || '',
        nomeCliente: row.nome_cliente || '',
        descricaoServicos: row.descricao_servicos || '',
        valorTotal,
        valorPago,
        status: getOrderPaymentStatus(valorTotal, valorPago),
        createdAt: row.created_at || null,
        updatedAt: row.updated_at || null,
    };
}

export function getOrderEventDetailLines(event) {
    if (!event?.metadata) {
        return [];
    }

    let meta;
    try {
        meta = JSON.parse(event.metadata);
    } catch {
        return [];
    }

    if (event.tipo === 'OS_ATUALIZADA' && meta.oldData && meta.newData) {
        const labels = {
            placa: 'Placa',
            nomeCliente: 'Cliente',
            descricaoServicos: 'Servicos',
            valorTotal: 'Valor total',
        };

        return Object.keys(meta.newData)
            .filter((key) => meta.oldData[key] !== meta.newData[key])
            .map((key) => {
                const oldValue = key === 'valorTotal' ? formatCurrencyBRL(meta.oldData[key]) : String(meta.oldData[key]);
                const newValue = key === 'valorTotal' ? formatCurrencyBRL(meta.newData[key]) : String(meta.newData[key]);
                return `${labels[key] || key}: ${oldValue} -> ${newValue}`;
            });
    }

    if (event.tipo === 'PAGAMENTO_ADICIONADO' || event.tipo === 'PAGAMENTO_REMOVIDO') {
        const lines = [];
        if (meta.valor != null) {
            lines.push(`Valor: ${formatCurrencyBRL(meta.valor)}`);
        }
        if (meta.formaPagamento) {
            lines.push(`Metodo: ${meta.formaPagamento}`);
        }
        if (meta.paymentId != null) {
            lines.push(`Pagamento ID: ${meta.paymentId}`);
        }
        return lines;
    }

    if (event.tipo === 'OS_CRIADA') {
        const lines = [];
        if (meta.placa) {
            lines.push(`Placa: ${meta.placa}`);
        }
        if (meta.valorTotal != null) {
            lines.push(`Valor total inicial: ${formatCurrencyBRL(meta.valorTotal)}`);
        }
        return lines;
    }

    return [];
}
