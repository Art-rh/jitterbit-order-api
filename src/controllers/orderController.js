const orderModel = require("../models/orderModel");
const { mapRequestToOrder } = require("../utils/mapper");

// POST /order - Cria um novo pedido
function createOrder(req, res) {
  try {
    const { numeroPedido, valorTotal, dataCriacao, items } = req.body;

    if (!numeroPedido || !valorTotal || !dataCriacao || !items) {
      return res.status(400).json({
        error: "Campos obrigatórios faltando.",
        required: ["numeroPedido", "valorTotal", "dataCriacao", "items"],
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: "O campo 'items' deve ser um array com pelo menos um item.",
      });
    }

    // Converte os campos PT-BR para EN antes de salvar
    const mappedOrder = mapRequestToOrder(req.body);

    // Não deixa criar pedido duplicado
    const existing = orderModel.findOrderById(mappedOrder.orderId);
    if (existing) {
      return res.status(409).json({
        error: `Pedido '${mappedOrder.orderId}' já existe.`,
      });
    }

    const created = orderModel.createOrder(mappedOrder);

    return res.status(201).json({
      message: "Pedido criado com sucesso!",
      order: created,
    });
  } catch (error) {
    console.error("Erro ao criar pedido:", error.message);
    return res.status(500).json({
      error: "Erro interno ao criar o pedido.",
      details: error.message,
    });
  }
}

// GET /order/:orderId - Busca um pedido pelo ID
function getOrderById(req, res) {
  try {
    const { orderId } = req.params;
    const order = orderModel.findOrderById(orderId);

    if (!order) {
      return res.status(404).json({
        error: `Pedido '${orderId}' não encontrado.`,
      });
    }

    return res.status(200).json(order);
  } catch (error) {
    console.error("Erro ao buscar pedido:", error.message);
    return res.status(500).json({
      error: "Erro interno ao buscar o pedido.",
      details: error.message,
    });
  }
}

// GET /order/list - Lista todos os pedidos
function listOrders(req, res) {
  try {
    const orders = orderModel.findAllOrders();

    return res.status(200).json({
      total: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Erro ao listar pedidos:", error.message);
    return res.status(500).json({
      error: "Erro interno ao listar os pedidos.",
      details: error.message,
    });
  }
}

// PUT /order/:orderId - Atualiza um pedido existente
function updateOrder(req, res) {
  try {
    const { orderId } = req.params;
    const { numeroPedido, valorTotal, dataCriacao, items } = req.body;

    if (!valorTotal || !dataCriacao || !items) {
      return res.status(400).json({
        error: "Campos obrigatórios faltando.",
        required: ["valorTotal", "dataCriacao", "items"],
      });
    }

    const mappedOrder = mapRequestToOrder({
      numeroPedido: numeroPedido || orderId,
      valorTotal,
      dataCriacao,
      items,
    });

    const updated = orderModel.updateOrder(orderId, mappedOrder);

    if (!updated) {
      return res.status(404).json({
        error: `Pedido '${orderId}' não encontrado.`,
      });
    }

    return res.status(200).json({
      message: "Pedido atualizado com sucesso!",
      order: updated,
    });
  } catch (error) {
    console.error("Erro ao atualizar pedido:", error.message);
    return res.status(500).json({
      error: "Erro interno ao atualizar o pedido.",
      details: error.message,
    });
  }
}

// DELETE /order/:orderId - Remove um pedido
function deleteOrder(req, res) {
  try {
    const { orderId } = req.params;
    const deleted = orderModel.deleteOrder(orderId);

    if (!deleted) {
      return res.status(404).json({
        error: `Pedido '${orderId}' não encontrado.`,
      });
    }

    return res.status(200).json({
      message: `Pedido '${orderId}' deletado com sucesso!`,
    });
  } catch (error) {
    console.error("Erro ao deletar pedido:", error.message);
    return res.status(500).json({
      error: "Erro interno ao deletar o pedido.",
      details: error.message,
    });
  }
}

module.exports = {
  createOrder,
  getOrderById,
  listOrders,
  updateOrder,
  deleteOrder,
};
