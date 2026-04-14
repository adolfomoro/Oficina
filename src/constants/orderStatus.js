export const PAYMENT_METHOD_OPTIONS = ['PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'TRANSFERENCIA'];

export function getOrderPaymentStatus(valorTotal, valorPago) {
    const total = Number(valorTotal || 0);
    const paid = Number(valorPago || 0);

    if (total <= 0) {
        return 'ABERTO';
    }

    if (paid <= 0) {
        return 'ABERTO';
    }

    if (paid < total) {
        return 'PARCIAL';
    }

    return 'PAGO';
}

export function normalizePaymentMethod(method) {
    const value = String(method || 'PIX').trim().toUpperCase();
    return PAYMENT_METHOD_OPTIONS.includes(value) ? value : 'PIX';
}
