namespace backend.Models;

public class Purchase
{
    public int Id { get; set; }

    public int SupplierId { get; set; }

    public int? ProductId { get; set; }

    public int? Quantity { get; set; }

    public decimal? UnitPrice { get; set; }

    public decimal? TotalAmount { get; set; }

    public DateTime PurchaseDate { get; set; } = DateTime.UtcNow;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public decimal SubTotal { get; set; }

    public decimal TotalTax { get; set; }

    public decimal GrandTotal { get; set; }

    public string InvoiceNumber { get; set; } = "";

    public string? IdempotencyKey { get; set; }

    public string? Notes { get; set; }

    public ICollection<PurchaseItem> Items { get; set; } = new List<PurchaseItem>();
}