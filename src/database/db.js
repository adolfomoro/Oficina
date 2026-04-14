import * as SQLite from 'expo-sqlite';
import { normalizePaymentMethod } from '../constants/orderStatus';

const db = SQLite.openDatabaseSync('oficina.db');

export function initializeDatabase() {
    db.execSync(`
    CREATE TABLE IF NOT EXISTS ordens_servico (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      nome_cliente TEXT NOT NULL,
      descricao_servicos TEXT NOT NULL,
      valor_total REAL NOT NULL,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS pagamentos_os (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ordem_id INTEGER NOT NULL,
      valor REAL NOT NULL,
      forma_pagamento TEXT NOT NULL,
      created_at TEXT,
      FOREIGN KEY (ordem_id) REFERENCES ordens_servico(id)
    );

    CREATE TABLE IF NOT EXISTS eventos_os (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ordem_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT,
      FOREIGN KEY (ordem_id) REFERENCES ordens_servico(id)
    );
  `);

    ensureColumns();
}

function ensureColumns() {
    const columns = db.getAllSync(`PRAGMA table_info(ordens_servico)`);
    const names = new Set(columns.map((column) => column.name));

    if (!names.has('created_at')) {
        db.execSync(`ALTER TABLE ordens_servico ADD COLUMN created_at TEXT`);
    }

    if (!names.has('updated_at')) {
        db.execSync(`ALTER TABLE ordens_servico ADD COLUMN updated_at TEXT`);
    }

    db.execSync(`
      UPDATE ordens_servico
      SET created_at = COALESCE(created_at, datetime('now', 'localtime')),
        updated_at = COALESCE(updated_at, datetime('now', 'localtime'))
      WHERE created_at IS NULL OR updated_at IS NULL
    `);
}

export function createOrder({ placa, nomeCliente, descricaoServicos, valorTotal }) {
    const result = db.runSync(
        `
      INSERT INTO ordens_servico (
        placa,
        nome_cliente,
        descricao_servicos,
        valor_total,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `,
        [
            placa.trim().toUpperCase(),
            nomeCliente.trim(),
            descricaoServicos.trim(),
            Number(valorTotal),
        ]
    );

    createOrderEvent({
        orderId: result.lastInsertRowId,
        tipo: 'OS_CRIADA',
        descricao: 'Ordem de servico criada.',
        metadata: {
            valorTotal: Number(valorTotal),
            placa: placa.trim().toUpperCase(),
        },
    });

    return result;
}

export function searchOrdersByPlate(placa) {
    const term = placa.trim().toUpperCase();
    return db.getAllSync(
        `
      SELECT id, placa, nome_cliente, descricao_servicos, valor_total
          , COALESCE((
             SELECT SUM(valor)
             FROM pagamentos_os p
             WHERE p.ordem_id = ordens_servico.id
           ), 0) AS valor_pago
      FROM ordens_servico
      WHERE placa LIKE ?
      ORDER BY id DESC
    `,
        [`%${term}%`]
    );
}

export function getOrderById(id) {
    return db.getFirstSync(
        `
      SELECT
        id,
        placa,
        nome_cliente,
        descricao_servicos,
        valor_total,
        COALESCE((
            SELECT SUM(valor)
            FROM pagamentos_os p
            WHERE p.ordem_id = ordens_servico.id
        ), 0) AS valor_pago,
        created_at,
        updated_at
      FROM ordens_servico
      WHERE id = ?
      LIMIT 1
    `,
        [id]
    );
}

export function getLatestOrderByExactPlate(placa) {
    const normalizedPlate = String(placa || '').trim().toUpperCase();
    if (!normalizedPlate) {
        return null;
    }

    return db.getFirstSync(
        `
            SELECT
                id,
                placa,
                nome_cliente,
                descricao_servicos,
                valor_total,
                created_at,
                updated_at
            FROM ordens_servico
            WHERE placa = ?
            ORDER BY
                datetime(COALESCE(updated_at, created_at)) DESC,
                id DESC
            LIMIT 1
        `,
        [normalizedPlate]
    );
}

export function getClientSuggestionsByName(term, limit = 3) {
    const normalizedTerm = String(term || '').trim().toUpperCase();
    if (!normalizedTerm) {
        return [];
    }

    const safeLimit = Math.max(1, Number(limit) || 3);

    return db.getAllSync(
        `
            SELECT
                MIN(TRIM(nome_cliente)) AS nome_cliente,
                COUNT(*) AS total_os,
                MAX(datetime(COALESCE(updated_at, created_at))) AS ultima_data
            FROM ordens_servico
            WHERE TRIM(nome_cliente) <> ''
                AND UPPER(nome_cliente) LIKE ?
            GROUP BY LOWER(TRIM(nome_cliente))
            ORDER BY
                CASE
                    WHEN UPPER(MIN(TRIM(nome_cliente))) = ? THEN 0
                    WHEN UPPER(MIN(TRIM(nome_cliente))) LIKE ? THEN 1
                    ELSE 2
                END,
                total_os DESC,
                datetime(ultima_data) DESC
            LIMIT ?
        `,
        [`%${normalizedTerm}%`, normalizedTerm, `${normalizedTerm}%`, safeLimit]
    );
}

export function updateOrder({ id, placa, nomeCliente, descricaoServicos, valorTotal }) {
    const existing = getOrderById(id);
    if (!existing) {
        throw new Error('OS nao encontrada para atualizacao.');
    }

    const parsedTotal = Number(valorTotal);
    const paid = Number(existing.valor_pago || 0);

    if (parsedTotal < paid) {
        throw new Error('O valor total nao pode ser menor que o total ja pago nesta OS.');
    }

    const oldData = {
        placa: existing.placa,
        nomeCliente: existing.nome_cliente,
        descricaoServicos: existing.descricao_servicos,
        valorTotal: Number(existing.valor_total || 0),
    };

    const newData = {
        placa: placa.trim().toUpperCase(),
        nomeCliente: nomeCliente.trim(),
        descricaoServicos: descricaoServicos.trim(),
        valorTotal: parsedTotal,
    };

    const result = db.runSync(
        `
      UPDATE ordens_servico
      SET placa = ?,
          nome_cliente = ?,
          descricao_servicos = ?,
          valor_total = ?,
          updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `,
        [
            newData.placa,
            newData.nomeCliente,
            newData.descricaoServicos,
            newData.valorTotal,
            id,
        ]
    );

    const changedFields = [];
    if (oldData.placa !== newData.placa) changedFields.push('placa');
    if (oldData.nomeCliente !== newData.nomeCliente) changedFields.push('nome_cliente');
    if (oldData.descricaoServicos !== newData.descricaoServicos) changedFields.push('descricao_servicos');
    if (oldData.valorTotal !== newData.valorTotal) changedFields.push('valor_total');

    if (changedFields.length > 0) {
        createOrderEvent({
            orderId: id,
            tipo: 'OS_ATUALIZADA',
            descricao: 'Dados da OS atualizados.',
            metadata: {
                changedFields,
                oldData,
                newData,
            },
        });
    }

    return result;
}

export function getPaymentsByOrderId(orderId) {
    return db.getAllSync(
        `
          SELECT id, ordem_id, valor, forma_pagamento, created_at
          FROM pagamentos_os
          WHERE ordem_id = ?
          ORDER BY datetime(created_at) DESC, id DESC
        `,
        [orderId]
    );
}

export function addPaymentToOrder({ orderId, valor, formaPagamento }) {
    const parsedValue = Number(valor);
    const normalizedMethod = normalizePaymentMethod(formaPagamento);

    if (Number.isNaN(parsedValue) || parsedValue <= 0) {
        throw new Error('Valor de pagamento invalido.');
    }

    const order = getOrderById(orderId);
    if (!order) {
        throw new Error('OS nao encontrada para pagamento.');
    }

    const total = Number(order.valor_total || 0);
    const paid = Number(order.valor_pago || 0);
    const remaining = Math.max(total - paid, 0);

    if (parsedValue > remaining) {
        throw new Error(`Pagamento acima do restante. Restante atual: ${remaining.toFixed(2)}`);
    }

    const result = db.runSync(
        `
          INSERT INTO pagamentos_os (ordem_id, valor, forma_pagamento, created_at)
          VALUES (?, ?, ?, datetime('now', 'localtime'))
        `,
        [orderId, parsedValue, normalizedMethod]
    );

    db.runSync(
        `
          UPDATE ordens_servico
          SET updated_at = datetime('now', 'localtime')
          WHERE id = ?
        `,
        [orderId]
    );

    createOrderEvent({
        orderId,
        tipo: 'PAGAMENTO_ADICIONADO',
        descricao: `Pagamento registrado via ${normalizedMethod}.`,
        metadata: {
            paymentId: result.lastInsertRowId,
            valor: parsedValue,
            formaPagamento: normalizedMethod,
        },
    });

    return result;
}

export function removePaymentFromOrder({ paymentId, orderId }) {
    const existingPayment = db.getFirstSync(
        `
          SELECT id, valor, forma_pagamento
          FROM pagamentos_os
          WHERE id = ? AND ordem_id = ?
          LIMIT 1
        `,
        [paymentId, orderId]
    );

    if (!existingPayment) {
        throw new Error('Pagamento nao encontrado para exclusao.');
    }

    const result = db.runSync(
        `
          DELETE FROM pagamentos_os
            WHERE id = ? AND ordem_id = ?
        `,
        [paymentId, orderId]
    );

    db.runSync(
        `
          UPDATE ordens_servico
          SET updated_at = datetime('now', 'localtime')
          WHERE id = ?
        `,
        [orderId]
    );

    createOrderEvent({
        orderId,
        tipo: 'PAGAMENTO_REMOVIDO',
        descricao: `Pagamento removido (${existingPayment.forma_pagamento}).`,
        metadata: {
            paymentId,
            valor: Number(existingPayment.valor || 0),
            formaPagamento: existingPayment.forma_pagamento,
        },
    });

    return result;
}

export function getOrderEventsByOrderId(orderId) {
    return db.getAllSync(
        `
          SELECT id, ordem_id, tipo, descricao, metadata, created_at
          FROM eventos_os
          WHERE ordem_id = ?
          ORDER BY datetime(created_at) DESC, id DESC
        `,
        [orderId]
    );
}

export function getAllOrdersSortedByLastChange() {
    return db.getAllSync(`
      SELECT
        id,
        placa,
        nome_cliente,
        descricao_servicos,
        valor_total,
          COALESCE((
            SELECT SUM(valor)
            FROM pagamentos_os p
            WHERE p.ordem_id = ordens_servico.id
          ), 0) AS valor_pago,
        created_at,
        updated_at
      FROM ordens_servico
      ORDER BY
        datetime(COALESCE(updated_at, created_at)) DESC,
        datetime(created_at) DESC,
        id DESC
    `);
}

function createOrderEvent({ orderId, tipo, descricao, metadata }) {
    return db.runSync(
        `
      INSERT INTO eventos_os (ordem_id, tipo, descricao, metadata, created_at)
      VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
    `,
        [orderId, tipo, descricao, metadata ? JSON.stringify(metadata) : null]
    );
}
