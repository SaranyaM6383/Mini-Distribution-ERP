namespace backend.Models;

public class Sale
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public int? ProductId { get; set; }

    public int? Quantity { get; set; }

    public decimal? UnitPrice { get; set; }

    public decimal? TotalAmount { get; set; }

    public string PaymentType { get; set; } = "";

    public DateTime SaleDate { get; set; } = DateTime.UtcNow;

    public decimal? BalanceAmount { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public decimal GrandTotal { get; set; }

    public string? IdempotencyKey { get; set; }

    public string InvoiceNumber { get; set; } = "";

    public string? Notes { get; set; }

    public decimal? PaidAmount { get; set; }

    public decimal SubTotal { get; set; }

    public decimal TotalTax { get; set; }

    public ICollection<SaleItem> Items { get; set; } = new List<SaleItem>();
}