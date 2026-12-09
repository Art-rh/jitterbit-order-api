const { getDatabase, saveDatabase } = require("../database/database");

// Cria um pedido e seus itens no banco, usando transação pra garantir consistência
function createOrder(orderData) {
  const db = getDatabase();

  try {
    db.run("BEGIN TRANSACTION");

    db.run(
      `INSERT INTO "Order" (orderId, value, creationDate) VALUES (?, ?, ?)`,
      [orderData.orderId, orderData.value, orderData.creationDate]
    );

    for (const item of orderData.items) {
      db.run(
        `INSERT INTO Items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)`,
        [orderData.orderId, item.productId, item.quantity, item.price]
      );
    }

    db.run("COMMIT");
    saveDatabase();
    return orderData;
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  }
}

// Busca um pedido pelo orderId, retornando junto os itens dele
function findOrderById(orderId) {
  const db = getDatabase();

  const orderResult = db.exec(
    `SELECT orderId, value, creationDate FROM "Order" WHERE orderId = ?`,
    [orderId]
  );

  if (orderResult.length === 0 || orderResult[0].values.length === 0) {
    return null;
  }

  const orderRow = orderResult[0].values[0];
  const order = {
    orderId: orderRow[0],
    value: orderRow[1],
    creationDate: orderRow[2],
  };

  const itemsResult = db.exec(
    `SELECT productId, quantity, price FROM Items WHERE orderId = ?`,
    [orderId]
  );

  const items =
    itemsResult.length > 0
      ? itemsResult[0].values.map((row) => ({
          productId: row[0],
          quantity: row[1],
          price: row[2],
        }))
      : [];

  return { ...order, items };
}

// Lista todos os pedidos com seus itens, ordenados por data de criação (mais recente primeiro)
function findAllOrders() {
  const db = getDatabase();

  const ordersResult = db.exec(
    `SELECT orderId, value, creationDate FROM "Order" ORDER BY creationDate DESC`
  );

  if (ordersResult.length === 0) {
    return [];
  }

  return ordersResult[0].values.map((row) => {
    const orderId = row[0];

    const itemsResult = db.exec(
      `SELECT productId, quantity, price FROM Items WHERE orderId = ?`,
      [orderId]
    );

    const items =
      itemsResult.length > 0
        ? itemsResult[0].values.map((itemRow) => ({
            productId: itemRow[0],
            quantity: itemRow[1],
            price: itemRow[2],
          }))
        : [];

    return {
      orderId: row[0],
      value: row[1],
      creationDate: row[2],
      items,
    };
  });
}

// Atualiza o pedido: troca os dados e recria os itens do zero
function updateOrder(orderId, orderData) {
  const db = getDatabase();

  const existing = findOrderById(orderId);
  if (!existing) return null;

  try {
    db.run("BEGIN TRANSACTION");

    db.run(
      `UPDATE "Order" SET value = ?, creationDate = ? WHERE orderId = ?`,
      [orderData.value, orderData.creationDate, orderId]
    );

    // Remove itens antigos e insere os novos
    db.run(`DELETE FROM Items WHERE orderId = ?`, [orderId]);

    for (const item of orderData.items) {
      db.run(
        `INSERT INTO Items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)`,
        [orderId, item.productId, item.quantity, item.price]
      );
    }

    db.run("COMMIT");
    saveDatabase();
    return findOrderById(orderId);
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  }
}

// Deleta um pedido e todos os itens vinculados a ele
function deleteOrder(orderId) {
  const db = getDatabase();

  const existing = findOrderById(orderId);
  if (!existing) return false;

  try {
    db.run("BEGIN TRANSACTION");
    db.run(`DELETE FROM Items WHERE orderId = ?`, [orderId]);
    db.run(`DELETE FROM "Order" WHERE orderId = ?`, [orderId]);
    db.run("COMMIT");
    saveDatabase();
    return true;
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  }
}

module.exports = {
  createOrder,
  findOrderById,
  findAllOrders,
  updateOrder,
  deleteOrder,
};
