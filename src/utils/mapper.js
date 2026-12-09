/*
  Faz a conversão dos campos do payload de entrada (PT-BR)
  pro formato que vai ser salvo no banco (EN).

  Input:  { numeroPedido, valorTotal, dataCriacao, items: [{ idItem, quantidadeItem, valorItem }] }
  Output: { orderId, value, creationDate, items: [{ productId, quantity, price }] }
*/

function mapRequestToOrder(body) {
  const { numeroPedido, valorTotal, dataCriacao, items } = body;

  const creationDate = new Date(dataCriacao).toISOString();

  const mappedItems = items.map((item) => ({
    productId: parseInt(item.idItem, 10),
    quantity: item.quantidadeItem,
    price: item.valorItem,
  }));

  return {
    orderId: numeroPedido,
    value: valorTotal,
    creationDate,
    items: mappedItems,
  };
}

module.exports = { mapRequestToOrder };
