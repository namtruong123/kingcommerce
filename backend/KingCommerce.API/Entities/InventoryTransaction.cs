using KingCommerce.API.Enums;

namespace KingCommerce.API.Entities;

public class InventoryTransaction : BaseEntity
{
    public Guid ProductId { get; set; }

    public Product Product { get; set; } = null!;

    public int Quantity { get; set; }

    public InventoryTransactionType Type { get; set; } = InventoryTransactionType.Order;

    public string Note { get; set; } = string.Empty;
}
