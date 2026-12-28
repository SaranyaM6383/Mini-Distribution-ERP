namespace backend.Models;

public class Sale
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public int ProductId { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal TotalAmount { get; set; }

    public string PaymentType { get; set; } = "";

    public DateTime SaleDate { get; set; } = DateTime.UtcNow;
}